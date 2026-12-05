"use client";

import { useActionState } from "react";
import { createOwner } from "../actions";
import { initialState } from "@/lib/action-state";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";

export function SetupForm() {
  const [state, action] = useActionState(createOwner, initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold">إعداد حساب المالك</h1>
      <p className="text-sm text-muted">تظهر هذه الصفحة مرة واحدة فقط، قبل إنشاء حساب المالك.</p>
      <FormMessage state={state} />
      <Field label="رمز الإعداد (SETUP_TOKEN)" name="setupToken" error={state.fieldErrors?.setupToken}>
        <TextInput name="setupToken" type="password" dir="ltr" autoComplete="off" />
      </Field>
      <Field label="الاسم" name="fullName" error={state.fieldErrors?.fullName}>
        <TextInput state={state} name="fullName" autoComplete="name" />
      </Field>
      <Field label="البريد الإلكتروني" name="email" error={state.fieldErrors?.email}>
        <TextInput state={state} name="email" type="email" dir="ltr" autoComplete="email" />
      </Field>
      <Field label="كلمة المرور" name="password" error={state.fieldErrors?.password} hint="10 أحرف على الأقل">
        <TextInput name="password" type="password" autoComplete="new-password" />
      </Field>
      <Field label="تأكيد كلمة المرور" name="confirm" error={state.fieldErrors?.confirm}>
        <TextInput name="confirm" type="password" autoComplete="new-password" />
      </Field>
      <SubmitButton className="w-full" pendingText="جارٍ الإنشاء…">إنشاء حساب المالك</SubmitButton>
    </form>
  );
}
