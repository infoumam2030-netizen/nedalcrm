"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Upload } from "lucide-react";
import { Field, FormMessage, Select, SubmitButton, TextArea, TextInput } from "@/components/ui/form";
import { initialState, type ActionState } from "@/lib/action-state";
import { BLOCK_REASON_LABEL } from "@/lib/domain/activity";
import type { TaskStatus } from "@/lib/domain/task";
import { browserClient } from "@/lib/supabase/browser";
import {
  addComment, addLink, blockTask, cancelTask, markDelivered, recordFile, removeAttachment, reopenTask,
  requestDueChange, reviewTask, startTask, submitTask, toggleChecklist, updateAssignment,
} from "../actions";

function useRun() {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(initialState);
  const run = (fn: () => Promise<ActionState>) => start(async () => setState(await fn()));
  return { pending, state, run };
}

const box = "rounded-2xl border border-line bg-ink p-5";
const btn = "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors disabled:opacity-60";
const accent = `${btn} btn-shine bg-accent text-accent-ink hover:brightness-105`;
const outline = `${btn} border border-line-strong hover:border-accent hover:text-accent`;

export function ChecklistItem({ id, body, done, disabled }: { id: string; body: string; done: boolean; disabled: boolean }) {
  const { pending, run } = useRun();
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" defaultChecked={done} disabled={disabled || pending} onChange={(e) => run(() => toggleChecklist(id, e.target.checked))} className="size-5 accent-[var(--accent)]" />
        <span className={done ? "text-dim line-through" : ""}>{body}</span>
      </label>
    </li>
  );
}

export function AttachmentRemove({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <button type="button" disabled={pending} onClick={() => confirm("حذف المرفق؟") && run(() => removeAttachment(id))} className="flex size-9 items-center justify-center rounded-full text-dim hover:text-danger" aria-label="حذف المرفق">
      <Trash2 className="size-4" aria-hidden />
    </button>
  );
}

export function CommentForm({ taskId, canAskHelp }: { taskId: string; canAskHelp: boolean }) {
  const [state, action] = useActionState(addComment.bind(null, taskId), initialState);
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <label htmlFor="body" className="sr-only">تعليق</label>
      <TextArea name="body" placeholder="اكتب تعليقًا…" required maxLength={5000} />
      <div className="flex flex-wrap justify-end gap-2">
        {canAskHelp && <SubmitButton variant="outline" name="kind" value="help_request" pendingText="جارٍ الإرسال…">طلب مساعدة</SubmitButton>}
        <SubmitButton name="kind" value="comment" pendingText="جارٍ الإرسال…">إرسال</SubmitButton>
      </div>
    </form>
  );
}

function FileUpload({ taskId, purpose }: { taskId: string; purpose: "delivery" | "reference" }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<ActionState>(initialState);
  const router = useRouter();
  async function onFile(file: File) {
    if (file.size > 50 * 1024 * 1024) return setMsg({ ok: false, message: "الحد الأقصى لحجم الملف 50 ميجابايت." });
    setBusy(true);
    setMsg(initialState);
    const safe = file.name.normalize("NFKC").replace(/[^\p{L}\p{N}._-]+/gu, "-").slice(-120) || "file";
    const path = `${taskId}/${crypto.randomUUID()}-${safe}`;
    const { error } = await browserClient().storage.from("task-files").upload(path, file, { contentType: file.type || undefined, upsert: false });
    if (error) {
      setBusy(false);
      return setMsg({ ok: false, message: "تعذّر رفع الملف. تحقق من الاتصال وحاول مرة أخرى." });
    }
    const res = await recordFile(taskId, { path, name: file.name.slice(0, 200), size: file.size, mime: file.type || undefined, purpose });
    setBusy(false);
    setMsg(res);
    router.refresh();
  }
  return (
    <div className="space-y-2">
      <label className={`${outline} cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
        <Upload className="size-4" aria-hidden /> {busy ? "جارٍ الرفع…" : purpose === "delivery" ? "رفع ملف التسليم" : "رفع ملف مرجعي"}
        <input type="file" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void onFile(f); }} />
      </label>
      <FormMessage state={msg} />
    </div>
  );
}

function LinkForm({ taskId, purpose }: { taskId: string; purpose: "delivery" | "reference" }) {
  const [state, action] = useActionState(addLink.bind(null, taskId), initialState);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="purpose" value={purpose} />
      <FormMessage state={state} />
      <TextInput state={state.ok ? undefined : state} name="url" type="url" dir="ltr" placeholder="https://…" required aria-label="الرابط" />
      {state.fieldErrors?.url && <p className="text-xs text-danger">{state.fieldErrors.url[0]}</p>}
      <SubmitButton variant="outline" className="w-full" pendingText="جارٍ الإضافة…">إضافة رابط</SubmitButton>
    </form>
  );
}

export function WorkflowPanel(p: {
  taskId: string; status: TaskStatus; isAssignee: boolean; isOwner: boolean; canReview: boolean; canDeliver: boolean;
  draftDeliveries: number; dueInput: string; duePending: boolean;
}) {
  const { pending, state, run } = useRun();
  const [submitState, submitAction] = useActionState(submitTask.bind(null, p.taskId), initialState);
  const [reviewState, reviewAction] = useActionState(reviewTask.bind(null, p.taskId), initialState);
  const [blockState, blockAction] = useActionState(blockTask.bind(null, p.taskId), initialState);
  const [dueState, dueAction] = useActionState(requestDueChange.bind(null, p.taskId), initialState);
  const worker = p.isAssignee || p.isOwner;
  const canStart = worker && ["todo", "revisions_required", "blocked"].includes(p.status);
  const working = worker && ["in_progress", "revisions_required"].includes(p.status);
  const canBlock = worker && ["todo", "in_progress", "revisions_required"].includes(p.status);

  const sections: React.ReactNode[] = [];

  if (canStart) sections.push(
    <button key="start" type="button" disabled={pending} onClick={() => run(() => startTask(p.taskId))} className={accent}>
      {p.status === "revisions_required" ? "بدء التعديلات" : p.status === "blocked" ? "استئناف العمل" : "بدء العمل"}
    </button>,
  );

  if (working) sections.push(
    <div key="deliver" className="space-y-3">
      <h3 className="text-sm font-medium">التسليم</h3>
      <FileUpload taskId={p.taskId} purpose="delivery" />
      <LinkForm taskId={p.taskId} purpose="delivery" />
      <form action={submitAction} className="space-y-2 border-t border-line pt-3">
        <FormMessage state={submitState} />
        <TextArea name="note" placeholder="ملاحظة للمراجِع (اختياري)" maxLength={5000} />
        <SubmitButton className="w-full" pendingText="جارٍ الإرسال…">إرسال للمراجعة{p.draftDeliveries ? ` (${p.draftDeliveries})` : ""}</SubmitButton>
        {p.draftDeliveries === 0 && <p className="text-xs text-dim">أضف ملفًا أو رابط تسليم أولًا.</p>}
      </form>
    </div>,
  );

  if (p.canReview) sections.push(
    <form key="review" action={reviewAction} className="space-y-3">
      <h3 className="text-sm font-medium">المراجعة</h3>
      <FormMessage state={reviewState} />
      <Field label="ملاحظات" name="feedback" error={reviewState.fieldErrors?.feedback} hint="مطلوبة عند طلب التعديلات.">
        <TextArea state={reviewState} name="feedback" maxLength={5000} />
      </Field>
      <Field label="تقييم الجودة" name="quality">
        <Select state={reviewState} name="quality" defaultValue="">
          <option value="">بدون تقييم</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <SubmitButton name="decision" value="revisions_required" variant="outline" pendingText="…">طلب تعديلات</SubmitButton>
        <SubmitButton name="decision" value="approved" pendingText="…">اعتماد</SubmitButton>
      </div>
    </form>,
  );

  if (p.canDeliver) sections.push(
    <button key="delivered" type="button" disabled={pending} onClick={() => run(() => markDelivered(p.taskId))} className={accent}>تم التسليم للعميل</button>,
  );

  if (canBlock) sections.push(
    <details key="block" className="group">
      <summary className="cursor-pointer text-sm text-muted">الإبلاغ عن توقف</summary>
      <form action={blockAction} className="mt-3 space-y-2">
        <FormMessage state={blockState} />
        <Select state={blockState} name="reason" required aria-label="سبب التوقف" defaultValue="">
          <option value="">اختر السبب</option>
          {Object.entries(BLOCK_REASON_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <TextArea state={blockState} name="note" placeholder="توضيح" maxLength={2000} />
        <SubmitButton variant="danger" className="w-full" pendingText="…">تسجيل التوقف</SubmitButton>
      </form>
    </details>,
  );

  if (p.isAssignee && !["approved", "delivered", "cancelled"].includes(p.status)) sections.push(
    <details key="due" className="group">
      <summary className="cursor-pointer text-sm text-muted">طلب تمديد الموعد</summary>
      {p.duePending ? <p className="mt-2 text-xs text-warning">لديك طلب تمديد قيد المراجعة.</p> : (
        <form action={dueAction} className="mt-3 space-y-2">
          <FormMessage state={dueState} />
          <Field label="الموعد المطلوب" name="requested_due_at" error={dueState.fieldErrors?.requested_due_at}>
            <TextInput state={dueState} name="requested_due_at" type="datetime-local" dir="ltr" defaultValue={p.dueInput} required />
          </Field>
          <Field label="السبب" name="reason" error={dueState.fieldErrors?.reason}>
            <TextArea state={dueState} name="reason" required maxLength={2000} />
          </Field>
          <SubmitButton variant="outline" className="w-full" pendingText="…">إرسال الطلب</SubmitButton>
        </form>
      )}
    </details>,
  );

  if (worker && !["approved", "delivered", "cancelled", "in_review"].includes(p.status)) sections.push(
    <details key="ref" className="group">
      <summary className="cursor-pointer text-sm text-muted">إضافة ملف مرجعي</summary>
      <div className="mt-3 space-y-2"><FileUpload taskId={p.taskId} purpose="reference" /><LinkForm taskId={p.taskId} purpose="reference" /></div>
    </details>,
  );

  if (!sections.length) {
    return <div className={`${box} text-sm text-muted`}>{p.status === "in_review" ? "المهمة بانتظار المراجعة." : "لا توجد إجراءات متاحة لك الآن."}</div>;
  }
  return (
    <div className={`${box} space-y-5`}>
      <FormMessage state={state} />
      {sections}
    </div>
  );
}

export function OwnerTools(p: {
  taskId: string; status: TaskStatus; people: { id: string; name: string; canReview: boolean }[];
  assigneeId: string; reviewerId: string | null; dueInput: string;
}) {
  const [state, action] = useActionState(updateAssignment.bind(null, p.taskId), initialState);
  const { pending, state: s2, run } = useRun();
  return (
    <details className={box}>
      <summary className="cursor-pointer text-sm font-medium">أدوات المدير</summary>
      <form action={action} className="mt-4 space-y-3">
        <FormMessage state={state} />
        <Field label="المسؤول" name="assignee_id">
          <Select state={state} name="assignee_id" defaultValue={p.assigneeId}>
            {p.people.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
        </Field>
        <Field label="المراجِع" name="reviewer_id" error={state.fieldErrors?.reviewer_id}>
          <Select state={state} name="reviewer_id" defaultValue={p.reviewerId ?? ""}>
            <option value="">المدير</option>
            {p.people.filter((x) => x.canReview).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
        </Field>
        <Field label="الموعد" name="due_at" error={state.fieldErrors?.due_at}>
          <TextInput state={state} name="due_at" type="datetime-local" dir="ltr" defaultValue={p.dueInput} />
        </Field>
        <SubmitButton variant="outline" className="w-full">حفظ</SubmitButton>
      </form>
      <div className="mt-4 border-t border-line pt-4">
        <FormMessage state={s2} />
        {p.status === "cancelled" ? (
          <button type="button" disabled={pending} onClick={() => run(() => reopenTask(p.taskId))} className={outline}>إعادة فتح المهمة</button>
        ) : p.status !== "delivered" && (
          <button type="button" disabled={pending} onClick={() => confirm("إلغاء هذه المهمة؟") && run(() => cancelTask(p.taskId))} className={`${btn} border border-danger/40 text-danger hover:bg-danger-wash`}>إلغاء المهمة</button>
        )}
      </div>
    </details>
  );
}
