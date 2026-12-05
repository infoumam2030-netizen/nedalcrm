/** Arabic labels for activity_logs.action values. Unknown actions fall back to the raw key. */
const LABELS: Record<string, string> = {
  "task.created": "أنشأ المهمة",
  "task.updated": "عدّل المهمة",
  "task.status_changed": "غيّر الحالة",
  "task.submitted": "أرسل المهمة للمراجعة",
  "task.approved": "اعتمد المهمة",
  "task.revisions_requested": "طلب تعديلات",
  "task.deleted": "حذف المهمة",
  "task.restored": "استعاد المهمة",
  "task.reassigned": "غيّر المسؤول",
  "task.due_changed": "غيّر الموعد النهائي",
  "clients.created": "أضاف عميلًا",
  "clients.updated": "عدّل بيانات العميل",
  "profiles.created": "أضاف عضوًا",
  "profiles.updated": "عدّل ملف عضو",
  "scoring_rules.created": "حدّث أوزان التقييم",
  "attachment.added": "أضاف مرفقًا",
  "attachment.removed": "حذف مرفقًا",
  "comment.added": "أضاف تعليقًا",
  "task.commented": "علّق",
  "task.help_requested": "طلب مساعدة",
  "task.delivered": "سجّل التسليم للعميل",
  "due_request.created": "طلب تمديد الموعد",
  "due_request.approved": "وافق على تمديد الموعد",
  "due_request.rejected": "رفض تمديد الموعد",
  "client.created": "أضاف عميلًا",
  "client.updated": "عدّل بيانات العميل",
  "profile.updated": "عدّل ملفًا شخصيًا",
  "invitation.created": "أنشأ دعوة",
  "demo.purged": "حذف البيانات التجريبية",
  "demo.seeded": "أنشأ بيانات تجريبية",
};
export function activityLabel(action: string): string {
  return LABELS[action] ?? action;
}

export const BLOCK_REASON_LABEL: Record<string, string> = {
  waiting_client_files: "بانتظار ملفات من العميل",
  waiting_client_reply: "بانتظار رد العميل",
  waiting_manager_review: "بانتظار قرار المدير",
  waiting_teammate: "بانتظار زميل",
  technical_issue: "مشكلة تقنية",
  other: "سبب آخر",
};
