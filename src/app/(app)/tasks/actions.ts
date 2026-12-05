"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { TASK_PRIORITIES } from "@/lib/domain/task";
import { formValues, type ActionState } from "@/lib/action-state";
import { toArabicError } from "@/lib/errors";
import { fieldErrors, httpUrl, optionalText, optionalUuid, requiredText, riyadhDateTime, uuid } from "@/lib/validation/common";
import { done } from "@/server/act";
import { requireOwner, requireUser } from "@/server/auth";
import { createClient } from "@/server/supabase";

const BLOCK_REASONS = ["waiting_client_files", "waiting_client_reply", "waiting_manager_review", "waiting_teammate", "technical_issue", "other"] as const;

/* ---------------- Owner: create / cancel / checklist ---------------- */

const createSchema = z.object({
  title: requiredText("عنوان المهمة", 200).refine((v) => v.length >= 2, { error: "العنوان قصير جدًا." }),
  client_id: uuid,
  assignee_id: uuid,
  due_at: riyadhDateTime,
  priority: z.enum(TASK_PRIORITIES).default("normal"),
  reviewer_id: optionalUuid,
  category_id: optionalUuid,
  brief: optionalText(10000),
  estimated_hours: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().positive({ error: "قيمة غير صحيحة." }).max(999).optional()),
  checklist: optionalText(5000),
});

export async function createTask(_: ActionState, fd: FormData): Promise<ActionState> {
  const owner = await requireOwner();
  const values = formValues(fd);
  const parsed = createSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values, message: "راجع الحقول المطلوبة." };
  const d = parsed.data;
  if (d.reviewer_id && d.reviewer_id === d.assignee_id) {
    return { ok: false, values, fieldErrors: { reviewer_id: ["المراجِع لا يمكن أن يكون نفس المسؤول عن التنفيذ."] } };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      title: d.title, client_id: d.client_id, assignee_id: d.assignee_id, due_at: d.due_at.toISOString(),
      priority: d.priority, reviewer_id: d.reviewer_id ?? null, category_id: d.category_id ?? null,
      brief: d.brief, estimated_hours: d.estimated_hours ?? null, created_by: owner.id,
    })
    .select("id")
    .single();
  if (error) return { ok: false, message: toArabicError(error), values };

  const items = (d.checklist ?? "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 50);
  if (items.length) {
    await supabase.from("task_checklist_items").insert(items.map((body, i) => ({ task_id: data.id, body, sort_order: i })));
  }
  redirect(`/tasks/${data.id}?created=1`);
}

export async function cancelTask(taskId: string): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ status: "cancelled" }).eq("id", uuid.parse(taskId));
  return done(error, "تم إلغاء المهمة.");
}

export async function reopenTask(taskId: string): Promise<ActionState> {
  await requireOwner();
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ status: "todo", blocked_reason: null, blocked_note: null }).eq("id", uuid.parse(taskId));
  return done(error, "أُعيد فتح المهمة.");
}

const reassignSchema = z.object({ assignee_id: uuid, reviewer_id: optionalUuid, due_at: riyadhDateTime });
export async function updateAssignment(taskId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireOwner();
  const values = formValues(fd);
  const parsed = reassignSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({
    assignee_id: parsed.data.assignee_id, reviewer_id: parsed.data.reviewer_id ?? null, due_at: parsed.data.due_at.toISOString(),
  }).eq("id", uuid.parse(taskId));
  return done(error, "تم حفظ التعديلات.", values);
}

export async function toggleChecklist(itemId: string, isDone: boolean): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("task_checklist_items").update({ is_done: isDone }).eq("id", uuid.parse(itemId));
  return done(error, "");
}

/* ---------------- Workflow RPCs (assignee / reviewer) ---------------- */

export async function startTask(taskId: string): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("start_task", { p_task_id: uuid.parse(taskId) });
  return done(error, "بدأ العمل على المهمة.");
}

export async function submitTask(taskId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const note = optionalText(5000).safeParse(fd.get("note") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_task", { p_task_id: uuid.parse(taskId), p_note: note.success ? note.data : null });
  return done(error, "تم الإرسال للمراجعة.");
}

const reviewSchema = z.discriminatedUnion("decision", [
  z.object({
    decision: z.literal("approved"),
    feedback: optionalText(5000),
    quality: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().min(1).max(5).optional()),
  }),
  z.object({
    decision: z.literal("revisions_required"),
    feedback: requiredText("ملاحظات التعديل", 5000),
    quality: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().int().min(1).max(5).optional()),
  }),
]);

export async function reviewTask(taskId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const values = formValues(fd);
  const parsed = reviewSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values, message: "اكتب ملاحظات التعديل المطلوبة." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_task", {
    p_task_id: uuid.parse(taskId), p_decision: parsed.data.decision,
    p_feedback: parsed.data.feedback, p_quality: parsed.data.quality ?? null,
  });
  return done(error, parsed.data.decision === "approved" ? "تم اعتماد المهمة." : "تم طلب التعديلات وإشعار المسؤول.", values);
}

export async function markDelivered(taskId: string): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_task_delivered", { p_task_id: uuid.parse(taskId) });
  return done(error, "تم تسجيل التسليم للعميل.");
}

const blockSchema = z.object({ reason: z.enum(BLOCK_REASONS, { error: "اختر السبب." }), note: optionalText(2000) });
export async function blockTask(taskId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const values = formValues(fd);
  const parsed = blockSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.rpc("block_task", { p_task_id: uuid.parse(taskId), p_reason: parsed.data.reason, p_note: parsed.data.note });
  return done(error, "تم تسجيل التوقف وإبلاغ المدير.", values);
}

const dueSchema = z.object({ requested_due_at: riyadhDateTime, reason: requiredText("السبب", 2000).refine((v) => v.length >= 3, { error: "اكتب سببًا واضحًا." }) });
export async function requestDueChange(taskId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const values = formValues(fd);
  const parsed = dueSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_due_date_change", {
    p_task_id: uuid.parse(taskId), p_requested_due_at: parsed.data.requested_due_at.toISOString(), p_reason: parsed.data.reason,
  });
  return done(error, "تم إرسال طلب التمديد للمدير.", values);
}

/* ---------------- Attachments & comments ---------------- */

const linkSchema = z.object({ url: httpUrl, title: optionalText(200), purpose: z.enum(["reference", "delivery"]).default("delivery") });
export async function addLink(taskId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const values = formValues(fd);
  const parsed = linkSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.from("task_attachments").insert({
    task_id: uuid.parse(taskId), kind: "link", purpose: parsed.data.purpose, url: parsed.data.url,
    title: parsed.data.title, uploaded_by: user.id,
  });
  return done(error, "تمت إضافة الرابط.", values);
}

const fileMeta = z.object({
  path: z.string().min(40).max(400),
  name: z.string().min(1).max(200),
  size: z.coerce.number().int().nonnegative().max(52428800),
  mime: z.string().max(200).optional(),
  purpose: z.enum(["reference", "delivery"]),
});

/**
 * Records a file the browser already uploaded to the private bucket (Storage RLS
 * checked access at upload time). The path must live under this task's folder.
 */
export async function recordFile(taskId: string, meta: z.input<typeof fileMeta>): Promise<ActionState> {
  const user = await requireUser();
  const id = uuid.parse(taskId);
  const m = fileMeta.safeParse(meta);
  if (!m.success || !m.data.path.startsWith(`${id}/`) || m.data.path.includes("..")) {
    return { ok: false, message: "مسار الملف غير صالح." };
  }
  const supabase = await createClient();
  const folder = m.data.path.slice(0, m.data.path.lastIndexOf("/"));
  const file = m.data.path.slice(m.data.path.lastIndexOf("/") + 1);
  const { data: found } = await supabase.storage.from("task-files").list(folder, { search: file, limit: 1 });
  if (!found?.some((o) => o.name === file)) return { ok: false, message: "لم يكتمل رفع الملف. حاول مرة أخرى." };
  const { error } = await supabase.from("task_attachments").insert({
    task_id: id, kind: "file", purpose: m.data.purpose, storage_path: m.data.path, title: m.data.name,
    size_bytes: m.data.size, mime_type: m.data.mime ?? null, uploaded_by: user.id,
  });
  return done(error, "تم رفع الملف.");
}

export async function removeAttachment(attachmentId: string): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("task_attachments").delete().eq("id", uuid.parse(attachmentId)).is("submission_id", null).select("id");
  if (!error && !data?.length) return { ok: false, message: "لا يمكن حذف مرفق تم إرساله للمراجعة." };
  return done(error, "تم حذف المرفق.");
}

const commentSchema = z.object({ body: requiredText("التعليق", 5000), kind: z.enum(["comment", "help_request"]).default("comment") });
export async function addComment(taskId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const values = formValues(fd);
  const parsed = commentSchema.safeParse(values);
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error), values };
  const supabase = await createClient();
  const { error } = await supabase.from("task_comments").insert({
    task_id: uuid.parse(taskId), author_id: user.id, body: parsed.data.body, kind: parsed.data.kind,
  });
  return done(error, parsed.data.kind === "help_request" ? "تم إرسال طلب المساعدة للمدير." : "تمت إضافة التعليق.");
}
