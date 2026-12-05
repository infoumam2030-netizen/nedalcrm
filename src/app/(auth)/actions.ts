"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { appUrl } from "@/lib/env";
import { formValues, type ActionState } from "@/lib/action-state";
import { toArabicError } from "@/lib/errors";
import { email, fieldErrors, password } from "@/lib/validation/common";
import { createAdminClient, createClient } from "@/server/supabase";
import { safeEqual, safeNext } from "@/server/tokens";
import { findOpenInvitation, ownerExists } from "@/server/invitations";

const loginSchema = z.object({ email, password: z.string().min(1, { error: "كلمة المرور مطلوبة." }) });

export async function signIn(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values: formValues(fd) };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { ok: false, message: toArabicError(error), values: formValues(fd) };

  // With MFA enrolled, the database returns no rows until the second factor is done
  // (migration 20261206000200), so the profile check happens after /mfa.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    redirect(`/mfa?next=${encodeURIComponent(safeNext(fd.get("next"), "/"))}`);
  }
  const { data: profile } = await supabase.from("profiles").select("role, status").eq("id", data.user.id).maybeSingle();
  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    return { ok: false, message: "هذا الحساب غير مفعّل. تواصل مع المالك.", values: formValues(fd) };
  }
  redirect(safeNext(fd.get("next"), profile.role === "owner" ? "/overview" : "/my-day"));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function requestPasswordReset(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = z.object({ email }).safeParse({ email: fd.get("email") });
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values: formValues(fd) };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl()}/auth/confirm?next=/reset-password`,
  });
  // Same answer whether or not the account exists (no account enumeration).
  return { ok: true, message: "إذا كان البريد مسجلًا لدينا، سيصلك رابط لإعادة تعيين كلمة المرور." };
}

const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { error: "كلمتا المرور غير متطابقتين.", path: ["confirm"] });

export async function updatePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = newPasswordSchema.safeParse({ password: fd.get("password"), confirm: fd.get("confirm") });
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, message: toArabicError(error) };
  redirect("/");
}

export async function verifyMfa(_: ActionState, fd: FormData): Promise<ActionState> {
  const code = String(fd.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, fieldErrors: { code: ["أدخل الرمز المكوّن من 6 أرقام."] } };
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.[0];
  if (!factor) redirect("/");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { ok: false, message: "الرمز غير صحيح أو منتهي. حاول مرة أخرى." };
  const { data: claims } = await supabase.auth.getClaims();
  const { data: profile } = await supabase.from("profiles").select("status").eq("id", claims?.claims?.sub ?? "").maybeSingle();
  if (!profile || profile.status !== "active") {
    await supabase.auth.signOut();
    return { ok: false, message: "هذا الحساب غير مفعّل. تواصل مع المالك." };
  }
  redirect(safeNext(fd.get("next"), "/"));
}

// ---------------- Invitations ----------------

const acceptSchema = z
  .object({ fullName: z.string().trim().min(2, { error: "الاسم مطلوب." }).max(120), password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { error: "كلمتا المرور غير متطابقتين.", path: ["confirm"] });

export async function acceptInvitation(token: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = acceptSchema.safeParse({ fullName: fd.get("fullName"), password: fd.get("password"), confirm: fd.get("confirm") });
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values: formValues(fd) };
  const invite = await findOpenInvitation(token);
  if (!invite) return { ok: false, message: "رابط الدعوة غير صالح أو منتهي أو مستخدم من قبل." };

  const admin = createAdminClient();
  // Claim the invitation atomically first so a double submit cannot create two accounts.
  const { data: claimed } = await admin
    .from("invitations").update({ accepted_at: new Date().toISOString() })
    .eq("id", invite.id).is("accepted_at", null).select("id").maybeSingle();
  if (!claimed) return { ok: false, message: "تم استخدام هذه الدعوة بالفعل." };

  const { data: created, error } = await admin.auth.admin.createUser({
    email: invite.email, password: parsed.data.password, email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });
  if (error || !created.user) {
    await admin.from("invitations").update({ accepted_at: null }).eq("id", invite.id);
    const exists = /already|registered|exists/i.test(error?.message ?? "");
    return { ok: false, message: exists ? "يوجد حساب بهذا البريد بالفعل. سجّل الدخول أو اطلب من المالك دعوة ببريد آخر." : toArabicError(error), values: formValues(fd) };
  }
  const uid = created.user.id;
  const p1 = await admin.from("profiles").insert({ id: uid, full_name: parsed.data.fullName, role: invite.role, can_review: invite.can_review });
  const p2 = p1.error ? p1 : await admin.from("profile_private").insert({ profile_id: uid, email: invite.email });
  if (p1.error || p2.error) {
    await admin.auth.admin.deleteUser(uid);
    await admin.from("invitations").update({ accepted_at: null }).eq("id", invite.id);
    return { ok: false, message: "تعذر إنشاء الحساب. حاول مرة أخرى.", values: formValues(fd) };
  }
  await admin.from("invitations").update({ accepted_by: uid }).eq("id", invite.id);

  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email: invite.email, password: parsed.data.password });
  redirect(invite.role === "owner" ? "/overview" : "/my-day");
}

// ---------------- One-time owner setup ----------------

const setupSchema = z
  .object({ setupToken: z.string().min(1, { error: "رمز الإعداد مطلوب." }), fullName: z.string().trim().min(2, { error: "الاسم مطلوب." }), email, password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { error: "كلمتا المرور غير متطابقتين.", path: ["confirm"] });

export async function createOwner(_: ActionState, fd: FormData): Promise<ActionState> {
  const expected = process.env.SETUP_TOKEN;
  if (!expected || expected.length < 16) return { ok: false, message: "الإعداد غير مفعّل: أضف SETUP_TOKEN (16 حرفًا على الأقل) في متغيرات البيئة." };
  const parsed = setupSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values: formValues(fd) };
  if (!safeEqual(parsed.data.setupToken, expected)) return { ok: false, message: "رمز الإعداد غير صحيح.", values: formValues(fd) };
  if (await ownerExists()) return { ok: false, message: "تم إعداد حساب المالك مسبقًا." };

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: parsed.data.email, password: parsed.data.password, email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });
  if (error || !created.user) return { ok: false, message: toArabicError(error), values: formValues(fd) };
  const uid = created.user.id;
  const p1 = await admin.from("profiles").insert({ id: uid, full_name: parsed.data.fullName, role: "owner", can_review: true });
  const p2 = p1.error ? p1 : await admin.from("profile_private").insert({ profile_id: uid, email: parsed.data.email });
  if (p1.error || p2.error) {
    await admin.auth.admin.deleteUser(uid);
    return { ok: false, message: "تعذر إنشاء حساب المالك.", values: formValues(fd) };
  }
  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  redirect("/account?welcome=1");
}
