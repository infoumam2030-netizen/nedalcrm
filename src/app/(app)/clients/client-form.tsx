"use client";

import { useActionState } from "react";
import { Field, FormMessage, Select, SubmitButton, TextArea, TextInput } from "@/components/ui/form";
import { initialState, type ActionState } from "@/lib/action-state";
import { CLIENT_STATUS_LABEL } from "@/lib/domain/client";

type Values = Record<string, string | null | undefined>;

export function ClientForm({ action, initial = {}, people, submitLabel }: {
  action: (s: ActionState, fd: FormData) => Promise<ActionState>;
  initial?: Values; people: { id: string; full_name: string }[]; submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const e = state.fieldErrors ?? {};
  const d = (k: string) => initial[k] ?? undefined;
  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="اسم العميل" name="name" required error={e.name}>
          <TextInput state={state} name="name" required maxLength={160} defaultValue={d("name")} />
        </Field>
        <Field label="النشاط التجاري" name="business_category" error={e.business_category}>
          <TextInput state={state} name="business_category" maxLength={120} defaultValue={d("business_category")} placeholder="مطعم، عيادة، متجر…" />
        </Field>
        <Field label="الحالة" name="status" error={e.status}>
          <Select state={state} name="status" defaultValue={d("status") ?? "new"}>
            {Object.entries(CLIENT_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="مدير الحساب" name="account_manager_id" error={e.account_manager_id} hint="يرى بيانات التواصل لهذا العميل.">
          <Select state={state} name="account_manager_id" defaultValue={d("account_manager_id") ?? ""}>
            <option value="">—</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </Select>
        </Field>
        <Field label="بداية العقد" name="contract_start_date" error={e.contract_start_date}>
          <TextInput state={state} name="contract_start_date" type="date" dir="ltr" defaultValue={d("contract_start_date")} />
        </Field>
        <Field label="تاريخ التجديد" name="renewal_date" error={e.renewal_date}>
          <TextInput state={state} name="renewal_date" type="date" dir="ltr" defaultValue={d("renewal_date")} />
        </Field>
      </div>
      <fieldset className="space-y-5 rounded-xl border border-line p-4">
        <legend className="px-2 text-sm text-muted">بيانات التواصل (للمدير فقط)</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="الشخص المسؤول" name="contact_person" error={e.contact_person}>
            <TextInput state={state} name="contact_person" defaultValue={d("contact_person")} />
          </Field>
          <Field label="الجوال" name="phone" error={e.phone}>
            <TextInput state={state} name="phone" type="tel" dir="ltr" defaultValue={d("phone")} />
          </Field>
          <Field label="واتساب" name="whatsapp" error={e.whatsapp}>
            <TextInput state={state} name="whatsapp" type="tel" dir="ltr" defaultValue={d("whatsapp")} />
          </Field>
          <Field label="البريد" name="email" error={e.email}>
            <TextInput state={state} name="email" type="email" dir="ltr" defaultValue={d("email")} />
          </Field>
          <Field label="الموقع" name="website" error={e.website}>
            <TextInput state={state} name="website" type="url" dir="ltr" defaultValue={d("website")} placeholder="https://" />
          </Field>
        </div>
        <Field label="ملاحظات" name="notes" error={e.notes}>
          <TextArea state={state} name="notes" defaultValue={d("notes")} />
        </Field>
      </fieldset>
      <p className="text-xs text-dim">قيمة العقد والفواتير تُدار في المرحلة 03 (الإدارة المالية) ضمن جداول خاصة بالمدير.</p>
      <div className="flex justify-end"><SubmitButton>{submitLabel}</SubmitButton></div>
    </form>
  );
}
