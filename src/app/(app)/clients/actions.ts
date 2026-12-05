"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { formValues, type ActionState } from "@/lib/action-state";
import { toArabicError } from "@/lib/errors";
import { fieldErrors, optionalText, optionalUuid, requiredText, uuid } from "@/lib/validation/common";
import { done } from "@/server/act";
import { requireOwner } from "@/server/auth";
import { createClient } from "@/server/supabase";

const CLIENT_STATUSES = ["new", "active", "paused", "needs_attention", "ended", "archived"] as const;
const optDate = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.iso.date({ error: "تاريخ غير صحيح." }).optional());
const optUrl = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.url({ error: "الرابط غير صحيح." }).refine((u) => /^https?:\/\//i.test(u), { error: "الرابط يجب أن يبدأ بـ http أو https." }).optional());
const optEmail = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.email({ error: "البريد غير صحيح." }).optional());

const clientSchema = z.object({
  name: requiredText("اسم العميل", 160),
  business_category: optionalText(120),
  status: z.enum(CLIENT_STATUSES).default("new"),
  account_manager_id: optionalUuid,
  contract_start_date: optDate,
  renewal_date: optDate,
}).refine((d) => !d.contract_start_date || !d.renewal_date || d.renewal_date >= d.contract_start_date, {
  error: "تاريخ التجديد يجب أن يكون بعد بداية العقد.", path: ["renewal_date"],
});

const contactSchema = z.object({
  contact_person: optionalText(120),
  phone: optionalText(40),
  whatsapp: optionalText(40),
  email: optEmail,
  website: optUrl,
  notes: optionalText(5000),
});

function clientRow(d: z.infer<typeof clientSchema>) {
  return {
    name: d.name, business_category: d.business_category, status: d.status,
    account_manager_id: d.account_manager_id ?? null,
    contract_start_date: d.contract_start_date ?? null, renewal_date: d.renewal_date ?? null,
  };
}

export async function createClientAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  const values = formValues(fd);
  const c = clientSchema.safeParse(values);
  const k = contactSchema.safeParse(values);
  if (!c.success || !k.success) {
    return { ok: false, values, message: "راجع الحقول.", fieldErrors: { ...(c.success ? {} : fieldErrors(c.error)), ...(k.success ? {} : fieldErrors(k.error)) } };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").insert({ ...clientRow(c.data), created_by: owner.id }).select("id").single();
  if (error) return { ok: false, message: toArabicError(error), values };
  const contact = { ...k.data, email: k.data.email ?? null, website: k.data.website ?? null };
  if (Object.values(contact).some(Boolean)) {
    await supabase.from("client_contacts").insert({ client_id: data.id, ...contact });
  }
  redirect(`/clients/${data.id}`);
}

export async function updateClientAction(clientId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireOwner();
  const id = uuid.parse(clientId);
  const values = formValues(fd);
  const c = clientSchema.safeParse(values);
  const k = contactSchema.safeParse(values);
  if (!c.success || !k.success) {
    return { ok: false, values, message: "راجع الحقول.", fieldErrors: { ...(c.success ? {} : fieldErrors(c.error)), ...(k.success ? {} : fieldErrors(k.error)) } };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("clients").update(clientRow(c.data)).eq("id", id);
  if (error) return { ok: false, message: toArabicError(error), values };
  const { error: e2 } = await supabase.from("client_contacts").upsert({
    client_id: id, ...k.data, email: k.data.email ?? null, website: k.data.website ?? null, updated_at: new Date().toISOString(),
  });
  return done(e2, "تم حفظ بيانات العميل.", values);
}
