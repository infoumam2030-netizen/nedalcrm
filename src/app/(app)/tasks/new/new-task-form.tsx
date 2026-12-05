"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, FormMessage, Select, SubmitButton, TextArea, TextInput } from "@/components/ui/form";
import { initialState } from "@/lib/action-state";
import { TASK_PRIORITIES, TASK_PRIORITY_LABEL } from "@/lib/domain/task";
import type { ClientLite, Person } from "@/server/data";
import { createTask } from "../actions";

export function NewTaskForm({ clients, people, categories, defaultDue, defaultClient }: {
  clients: ClientLite[]; people: Person[]; categories: { id: string; name: string }[]; defaultDue: string; defaultClient: string;
}) {
  const [state, action] = useActionState(createTask, initialState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5 rounded-2xl border border-line bg-ink p-5 sm:p-6" noValidate>
      <FormMessage state={state} />
      <Field label="عنوان المهمة" name="title" required error={e.title}>
        <TextInput state={state} name="title" required maxLength={200} placeholder="مثال: تصميم 3 منشورات لعرض الأسبوع" autoFocus />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="العميل" name="client_id" required error={e.client_id} hint={clients.length ? undefined : "أضف عميلًا أولًا من صفحة العملاء."}>
          <Select state={state} name="client_id" required defaultValue={defaultClient}>
            <option value="">اختر العميل</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.is_demo ? " (DEMO)" : ""}</option>)}
          </Select>
        </Field>
        <Field label="المسؤول عن التنفيذ" name="assignee_id" required error={e.assignee_id}>
          <Select state={state} name="assignee_id" required>
            <option value="">اختر الشخص</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.full_name}{p.role === "owner" ? " (أنا)" : ""}</option>)}
          </Select>
        </Field>
        <Field label="الموعد النهائي (بتوقيت الرياض)" name="due_at" required error={e.due_at}>
          <TextInput state={state} name="due_at" type="datetime-local" required defaultValue={defaultDue} dir="ltr" />
        </Field>
        <Field label="الأولوية" name="priority" error={e.priority}>
          <Select state={state} name="priority" defaultValue="normal">
            {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{TASK_PRIORITY_LABEL[p]}</option>)}
          </Select>
        </Field>
      </div>

      <details className="group rounded-xl border border-line p-4 open:pb-5">
        <summary className="cursor-pointer text-sm text-muted group-open:mb-4">تفاصيل إضافية (اختياري)</summary>
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="المراجِع" name="reviewer_id" error={e.reviewer_id} hint="اتركه فارغًا ليراجع المدير.">
              <Select state={state} name="reviewer_id">
                <option value="">المدير</option>
                {people.filter((p) => p.can_review && p.role !== "owner").map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
              </Select>
            </Field>
            <Field label="نوع الخدمة" name="category_id" error={e.category_id}>
              <Select state={state} name="category_id">
                <option value="">—</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="الساعات المقدّرة" name="estimated_hours" error={e.estimated_hours}>
              <TextInput state={state} name="estimated_hours" type="number" min={0.5} step={0.5} inputMode="decimal" dir="ltr" />
            </Field>
          </div>
          <Field label="الوصف / البريف" name="brief" error={e.brief}>
            <TextArea state={state} name="brief" maxLength={10000} />
          </Field>
          <Field label="قائمة التحقق" name="checklist" hint="بند في كل سطر." error={e.checklist}>
            <TextArea state={state} name="checklist" placeholder={"مراجعة الهوية\nاعتماد النصوص"} />
          </Field>
        </div>
      </details>

      <div className="flex justify-end gap-2">
        <Link href="/tasks" className="inline-flex min-h-11 items-center rounded-full px-5 text-sm text-muted hover:text-offwhite">إلغاء</Link>
        <SubmitButton pendingText="جارٍ الإنشاء…">إنشاء المهمة</SubmitButton>
      </div>
    </form>
  );
}
