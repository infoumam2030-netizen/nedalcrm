"use client";

import { useActionState } from "react";
import { acceptInvitation } from "../../actions";
import { initialState } from "@/lib/action-state";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";

export function AcceptForm({ token, email, fullName }: { token: string; email: string; fullName: string }) {
  const [state, action] = useActionState(acceptInvitation.bind(null, token), initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold">تفعيل حسابك</h1>
      <p className="text-sm text-muted">البريد: <span dir="ltr">{email}</span></p>
      <FormMessage state={state} />
      <Field label="الاسم" name="fullName" error={state.fieldErrors?.fullName}>
        <TextInput state={state} name="fullName" defaultValue={fullName} autoComplete="name" />
      </Field>
      <Field label="كلمة المرور" name="password" error={state.fieldErrors?.password} hint="10 أحرف على الأقل">
        <TextInput name="password" type="password" autoComplete="new-password" />
      </Field>
      <Field label="تأكيد كلمة المرور" name="confirm" error={state.fieldErrors?.confirm}>
        <TextInput name="confirm" type="password" autoComplete="new-password" />
      </Field>
      <SubmitButton className="w-full" pendingText="جارٍ التفعيل…">تفعيل الحساب</SubmitButton>
    </form>
  );
}
