"use server";

import { z } from "zod";
import { formValues, type ActionState } from "@/lib/action-state";
import { appUrl } from "@/lib/env";
import { toArabicError } from "@/lib/errors";
import { email, fieldErrors, requiredText, uuid } from "@/lib/validation/common";
import { done } from "@/server/act";
import { requireOwner } from "@/server/auth";
import { createClient } from "@/server/supabase";
import { newToken, tokenHashHex } from "@/server/tokens";

/** Invite lifetime in hours (INVITE_TTL_HOURS, default 72, clamped to 1 hour – 30 days). */
const inviteHours = () => Math.min(720, Math.max(1, Number(process.env.INVITE_TTL_HOURS) || 72));
const inviteSchema = z.object({
  full_name: requiredText("الاسم", 120).refine((v) => v.length >= 2, { error: "الاسم قصير جدًا." }),
  email,
  can_review: z.string().optional(),
});

/** Creates a one-time invite link. Only its SHA-256 is stored. */
export async function createInvite(_: ActionState, fd: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  const values = formValues(fd);
  const p = inviteSchema.safeParse(values);
  if (!p.success) return { ok: false, fieldErrors: fieldErrors(p.error), values };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("profile_private").select("profile_id").eq("email", p.data.email).maybeSingle();
  if (existing) return { ok: false, values, fieldErrors: { email: ["هذا البريد مسجل لعضو موجود."] } };

  const token = newToken();
  const { error } = await supabase.from("invitations").insert({
    email: p.data.email, full_name: p.data.full_name, role: "member", can_review: p.data.can_review === "on",
    token_hash: tokenHashHex(token), expires_at: new Date(Date.now() + inviteHours() * 3600000).toISOString(), created_by: owner.id,
  });
  if (error) return { ok: false, message: toArabicError(error), values };
  const res = done(null, `تم إنشاء الدعوة. انسخ الرابط وأرسله إلى ${p.data.full_name} (صالح ${inviteHours()} ساعة ولمرة واحدة).`);
  return { ...res, data: { link: `${appUrl()}/invite/${token}` } };
}

export async function revokeInvite(id: string): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase.from("invitations").update({ revoked_at: new Date().toISOString() }).eq("id", uuid.parse(id)).is("accepted_at", null);
  return done(error, "تم إلغاء الدعوة.");
}

export async function setMemberFlags(memberId: string, patch: { can_review?: boolean; status?: "active" | "suspended" }): Promise<ActionState> {
  const owner = await requireOwner();
  const id = uuid.parse(memberId);
  if (id === owner.id) return { ok: false, message: "لا يمكنك تعديل صلاحياتك من هنا." };
  const clean: Record<string, unknown> = {};
  if (typeof patch.can_review === "boolean") clean.can_review = patch.can_review;
  if (patch.status === "active" || patch.status === "suspended") clean.status = patch.status;
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(clean).eq("id", id).eq("role", "member");
  return done(error, patch.status === "suspended" ? "تم إيقاف الحساب. لن يتمكن من رؤية أي بيانات." : "تم الحفظ.");
}
