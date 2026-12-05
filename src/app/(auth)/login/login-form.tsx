"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "../actions";
import { initialState } from "@/lib/action-state";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";

export function LoginForm() {
  const [state, action] = useActionState(signIn, initialState);
  const next = useSearchParams().get("next") ?? "";
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Field label="البريد الإلكتروني" name="email" error={state.fieldErrors?.email}>
        <TextInput state={state} name="email" type="email" dir="ltr" autoComplete="email" required className="mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-ink px-4 text-left text-base focus:border-accent focus:outline-none" />
      </Field>
      <Field label="كلمة المرور" name="password" error={state.fieldErrors?.password}>
        <TextInput name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full" pendingText="جارٍ الدخول…">دخول</SubmitButton>
      <div className="flex justify-between text-xs">
        <a href="/forgot-password" className="text-muted hover:text-accent">نسيت كلمة المرور؟</a>
      </div>
    </form>
  );
}
