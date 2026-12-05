"use client";

import { useActionState } from "react";
import { updatePassword } from "../actions";
import { initialState } from "@/lib/action-state";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";

export default function ResetPasswordPage() {
  const [state, action] = useActionState(updatePassword, initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold">كلمة مرور جديدة</h1>
      <FormMessage state={state} />
      <Field label="كلمة المرور الجديدة" name="password" error={state.fieldErrors?.password} hint="10 أحرف على الأقل">
        <TextInput name="password" type="password" autoComplete="new-password" />
      </Field>
      <Field label="تأكيد كلمة المرور" name="confirm" error={state.fieldErrors?.confirm}>
        <TextInput name="confirm" type="password" autoComplete="new-password" />
      </Field>
      <SubmitButton className="w-full">حفظ</SubmitButton>
    </form>
  );
}
