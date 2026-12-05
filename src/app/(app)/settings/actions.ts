"use server";

import { z } from "zod";
import { formValues, type ActionState } from "@/lib/action-state";
import { done } from "@/server/act";
import { requireOwner } from "@/server/auth";
import { createClient } from "@/server/supabase";

const w = z.coerce.number().min(0, { error: "0–100" }).max(100, { error: "0–100" });
const weights = z.object({ w_completion: w, w_punctuality: w, w_quality: w, w_communication: w })
  .refine((d) => Math.round((d.w_completion + d.w_punctuality + d.w_quality + d.w_communication) * 100) === 10000, { error: "مجموع الأوزان يجب أن يساوي 100." });

export async function saveWeights(_: ActionState, fd: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  const values = formValues(fd);
  const p = weights.safeParse(values);
  if (!p.success) return { ok: false, message: p.error.issues[0]?.message ?? "قيم غير صحيحة.", values };
  const supabase = await createClient();
  const { error } = await supabase.from("scoring_rules").insert({ ...p.data, created_by: owner.id });
  return done(error, "تم حفظ نسخة جديدة من أوزان التقييم.", values);
}

export async function seedDemo(): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase.rpc("seed_demo_data");
  if (error?.message?.includes("already exists")) return { ok: false, message: "البيانات التجريبية موجودة بالفعل." };
  return done(error, "تم إنشاء البيانات التجريبية (عميل + 4 مهام). كلها موسومة DEMO.");
}

export async function purgeDemo(): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase.rpc("purge_demo_data");
  return done(error, "تم حذف كل البيانات التجريبية.");
}
