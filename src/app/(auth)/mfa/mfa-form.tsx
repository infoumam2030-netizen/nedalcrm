"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { verifyMfa } from "../actions";
import { initialState } from "@/lib/action-state";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";

export function MfaForm() {
  const [state, action] = useActionState(verifyMfa, initialState);
  const next = useSearchParams().get("next") ?? "/";
  return (
    <form action={action} className="space-y-4" noValidate>
      <h1 className="text-lg font-semibold">التحقق بخطوتين</h1>
      <p className="text-sm text-muted">أدخل الرمز من تطبيق المصادقة على هاتفك.</p>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Field label="رمز التحقق" name="code" error={state.fieldErrors?.code}>
        <TextInput name="code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={7} autoFocus />
      </Field>
      <SubmitButton className="w-full" pendingText="جارٍ التحقق…">تحقق</SubmitButton>
    </form>
  );
}
