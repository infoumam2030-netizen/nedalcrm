"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "../actions";
import { initialState } from "@/lib/action-state";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";

export default function ForgotPasswordPage() {
  const [state, action] = useActionState(requestPasswordReset, initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold">استعادة كلمة المرور</h1>
      <FormMessage state={state} />
      <Field label="البريد الإلكتروني" name="email" error={state.fieldErrors?.email}>
        <TextInput state={state} name="email" type="email" dir="ltr" autoComplete="email" />
      </Field>
      <SubmitButton className="w-full" pendingText="جارٍ الإرسال…">إرسال رابط الاستعادة</SubmitButton>
      <a href="/login" className="block text-center text-xs text-muted hover:text-accent">العودة لتسجيل الدخول</a>
    </form>
  );
}
