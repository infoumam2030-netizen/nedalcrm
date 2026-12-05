/** Maps database / auth errors to short Arabic messages for the UI. */
type DbError = { code?: string; message?: string } | null | undefined;

const BY_MESSAGE: [RegExp, string][] = [
  [/add at least one delivery/i, "أضف ملف أو رابط تسليم واحدًا على الأقل قبل الإرسال للمراجعة."],
  [/cannot review own|tasks_no_self_review|decided_by/i, "لا يمكن اعتماد أو مراجعة مهمتك بنفسك."],
  [/not allowed to review/i, "لست المراجِع المحدد لهذه المهمة."],
  [/no pending submission/i, "لا يوجد تسليم بانتظار المراجعة."],
  [/cannot be started/i, "لا يمكن بدء المهمة في حالتها الحالية."],
  [/cannot be submitted/i, "لا يمكن إرسال المهمة للمراجعة في حالتها الحالية."],
  [/invalid status transition/i, "هذا الانتقال بين الحالات غير مسموح."],
  [/task changed since/i, "تغيّرت المهمة بعد تقديم الطلب. تم إلغاء الطلب القديم، ويجب تقديم طلب جديد."],
  [/request is not pending/i, "تم اتخاذ قرار في هذا الطلب مسبقًا."],
  [/note required/i, "اكتب توضيحًا للسبب."],
  [/reviewer lacks review/i, "الشخص المختار لا يملك صلاحية المراجعة."],
  [/assignee is not an active/i, "المسؤول المختار غير نشط."],
  [/project does not belong/i, "المشروع لا يتبع هذا العميل."],
  [/task is not approved/i, "المهمة لم تُعتمد بعد."],
  [/clients_name_unique/i, "يوجد عميل بنفس الاسم."],
  [/invitations_one_open_per_email/i, "توجد دعوة مفتوحة لهذا البريد بالفعل."],
  [/due_date_requests_one_pending/i, "يوجد طلب تمديد قيد المراجعة لهذه المهمة."],
  [/requested_due_at/i, "الموعد المطلوب يجب أن يكون بعد الموعد الحالي."],
  [/w_completion|weights/i, "مجموع الأوزان يجب أن يساوي 100%."],
  [/Invalid login credentials/i, "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  [/Email not confirmed/i, "لم يتم تأكيد البريد الإلكتروني بعد."],
  [/rate limit|too many/i, "محاولات كثيرة. حاول بعد قليل."],
  [/Password should be|password.*(short|weak)/i, "كلمة المرور ضعيفة. استخدم 10 أحرف على الأقل."],
];

const BY_CODE: Record<string, string> = {
  "42501": "ليست لديك صلاحية لتنفيذ هذا الإجراء.",
  "23505": "هذا السجل موجود بالفعل.",
  "23514": "البيانات لا تحقق قواعد النظام.",
  "23503": "سجل مرتبط غير موجود.",
  "40001": "تغيّرت البيانات أثناء العملية. أعد المحاولة.",
  PGRST116: "السجل غير موجود أو لا تملك صلاحية الوصول إليه.",
};

export function toArabicError(err: DbError, fallback = "حدث خطأ غير متوقع. حاول مرة أخرى."): string {
  if (!err) return fallback;
  const msg = err.message ?? "";
  for (const [re, text] of BY_MESSAGE) if (re.test(msg)) return text;
  if (err.code && BY_CODE[err.code]) return BY_CODE[err.code];
  return fallback;
}
