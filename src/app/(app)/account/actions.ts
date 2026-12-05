"use server";

import { z } from "zod";
import { formValues, type ActionState } from "@/lib/action-state";
import { toArabicError } from "@/lib/errors";
import { fieldErrors, optionalText, password, requiredText } from "@/lib/validation/common";
import { done } from "@/server/act";
import { requireUser } from "@/server/auth";
import { createClient } from "@/server/supabase";

const profileSchema = z.object({ full_name: requiredText("الاسم", 120), job_title: optionalText(120), specialty: optionalText(120) });

export async function updateProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const values = formValues(fd);
  const p = profileSchema.safeParse(values);
  if (!p.success) return { ok: false, fieldErrors: fieldErrors(p.error), values };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(p.data).eq("id", user.id);
  return done(error, "تم حفظ الملف الشخصي.", values);
}

const pwSchema = z.object({ password, confirm: z.string() }).refine((d) => d.password === d.confirm, { error: "كلمتا المرور غير متطابقتين.", path: ["confirm"] });

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const p = pwSchema.safeParse({ password: fd.get("password"), confirm: fd.get("confirm") });
  if (!p.success) return { ok: false, fieldErrors: fieldErrors(p.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: p.data.password });
  if (error) return { ok: false, message: toArabicError(error) };
  return { ok: true, message: "تم تغيير كلمة المرور." };
}

/** Starts TOTP enrolment. Returns the QR (SVG data URI) and the manual secret. */
export async function startMfa(): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  // Remove abandoned, unverified factors first so enrolment can be retried.
  const { data: list } = await supabase.auth.mfa.listFactors();
  for (const f of list?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator" });
  if (error || !data) return { ok: false, message: toArabicError(error) };
  return { ok: true, data: { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret } };
}

export async function confirmMfa(factorId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const code = String(fd.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, fieldErrors: { code: ["أدخل الرمز المكوّن من 6 أرقام."] } };
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: z.string().min(1).parse(factorId), code });
  if (error) return { ok: false, message: "الرمز غير صحيح أو انتهت صلاحيته." };
  return done(null, "تم تفعيل التحقق بخطوتين. سيُطلب الرمز عند كل تسجيل دخول.");
}
