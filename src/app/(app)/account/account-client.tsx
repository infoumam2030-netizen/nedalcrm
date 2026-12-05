"use client";

import { useActionState, useState, useTransition } from "react";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";
import { initialState, type ActionState } from "@/lib/action-state";
import { changePassword, confirmMfa, startMfa, updateProfile } from "./actions";

export function ProfileForm({ initial }: { initial: { full_name: string; job_title: string; specialty: string } }) {
  const [state, action] = useActionState(updateProfile, initialState);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="الاسم" name="full_name" required error={state.fieldErrors?.full_name}>
        <TextInput state={state} name="full_name" defaultValue={initial.full_name} required />
      </Field>
      <Field label="المسمى الوظيفي" name="job_title"><TextInput state={state} name="job_title" defaultValue={initial.job_title} /></Field>
      <Field label="التخصص" name="specialty"><TextInput state={state} name="specialty" defaultValue={initial.specialty} /></Field>
      <div className="flex justify-end"><SubmitButton variant="outline">حفظ</SubmitButton></div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePassword, initialState);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="كلمة المرور الجديدة" name="password" error={state.fieldErrors?.password} hint="10 أحرف على الأقل.">
        <TextInput name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="تأكيد كلمة المرور" name="confirm" error={state.fieldErrors?.confirm}>
        <TextInput name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <div className="flex justify-end"><SubmitButton variant="outline">تغيير كلمة المرور</SubmitButton></div>
    </form>
  );
}

function Confirm({ factorId }: { factorId: string }) {
  const [state, action] = useActionState(confirmMfa.bind(null, factorId), initialState);
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <Field label="الرمز من التطبيق" name="code" error={state.fieldErrors?.code}>
        <TextInput name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr" required />
      </Field>
      <SubmitButton className="w-full">تأكيد التفعيل</SubmitButton>
    </form>
  );
}

export function MfaSetup({ enabled, required }: { enabled: boolean; required: boolean }) {
  const [pending, start] = useTransition();
  const [enroll, setEnroll] = useState<ActionState>(initialState);
  if (enabled) return <p className="rounded-xl bg-success-wash px-4 py-3 text-sm text-success">التحقق بخطوتين مفعّل على حسابك.</p>;
  return (
    <div className="space-y-4">
      {required && <p className="rounded-xl bg-warning-wash px-4 py-3 text-sm text-warning">حساب المدير يجب أن يفعّل التحقق بخطوتين.</p>}
      {!enroll.data ? (
        <>
          <FormMessage state={enroll} />
          <button type="button" disabled={pending} onClick={() => start(async () => setEnroll(await startMfa()))} className="min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-accent-ink disabled:opacity-60">
            {pending ? "…" : "تفعيل التحقق بخطوتين"}
          </button>
        </>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted">امسح الرمز بتطبيق مصادقة (Google Authenticator أو 1Password أو Authy)، ثم أدخل الرمز المكوّن من 6 أرقام.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- data: URI from Supabase, not a remote image */}
          <img src={enroll.data.qr} alt="رمز QR للتحقق بخطوتين" width={180} height={180} className="rounded-xl bg-white p-2" />
          <p className="text-xs text-dim">أو أدخل المفتاح يدويًا: <code dir="ltr" className="select-all text-muted">{enroll.data.secret}</code></p>
          <Confirm factorId={enroll.data.factorId} />
        </div>
      )}
    </div>
  );
}
