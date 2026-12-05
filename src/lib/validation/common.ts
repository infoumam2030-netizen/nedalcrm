import { z } from "zod";

export const uuid = z.uuid({ error: "قيمة غير صالحة." });
export const requiredText = (label: string, max = 200) =>
  z.string({ error: `${label} مطلوب.` }).trim().min(1, { error: `${label} مطلوب.` }).max(max, { error: `${label} طويل جدًا.` });
export const optionalText = (max = 5000) =>
  z.string().trim().max(max, { error: "النص طويل جدًا." }).optional().transform((v) => (v ? v : null));
export const email = z.string({ error: "البريد الإلكتروني مطلوب." }).trim().toLowerCase().pipe(z.email({ error: "البريد الإلكتروني غير صحيح." }));
export const password = z.string({ error: "كلمة المرور مطلوبة." }).min(10, { error: "كلمة المرور يجب ألا تقل عن 10 أحرف." }).max(128);
export const optionalUuid = z.preprocess((v) => (v === "" || v == null ? undefined : v), uuid.optional());
export const httpUrl = z.string().trim().pipe(z.url({ error: "الرابط غير صحيح." })).refine((u) => /^https?:\/\//i.test(u), { error: "الرابط يجب أن يبدأ بـ http أو https." });

/** <input type="datetime-local"> value interpreted as Asia/Riyadh (UTC+3, no DST). */
export const riyadhDateTime = z
  .string({ error: "الموعد مطلوب." })
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, { error: "الموعد غير صحيح." })
  .transform((v) => new Date(`${v}:00+03:00`));

export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}
