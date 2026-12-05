"use client";

import { useActionState, useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { Field, FormMessage, SubmitButton, TextInput } from "@/components/ui/form";
import { initialState, type ActionState } from "@/lib/action-state";
import { createInvite, revokeInvite, setMemberFlags } from "./actions";

export function InviteForm() {
  const [state, action] = useActionState(createInvite, initialState);
  const [copied, setCopied] = useState(false);
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      {state.data?.link && (
        <div className="flex items-center gap-2 rounded-xl border border-accent/40 bg-accent-wash p-3">
          <code className="min-w-0 flex-1 truncate text-xs" dir="ltr">{state.data.link}</code>
          <button type="button" onClick={() => navigator.clipboard.writeText(state.data!.link).then(() => setCopied(true))} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-medium text-accent-ink">
            <Copy className="size-3.5" aria-hidden /> {copied ? "تم النسخ" : "نسخ"}
          </button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الاسم" name="full_name" required error={state.fieldErrors?.full_name}>
          <TextInput state={state.ok ? undefined : state} name="full_name" required maxLength={120} />
        </Field>
        <Field label="البريد الإلكتروني" name="email" required error={state.fieldErrors?.email}>
          <TextInput state={state.ok ? undefined : state} name="email" type="email" dir="ltr" required />
        </Field>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="can_review" className="size-5 accent-[var(--accent)]" /> يستطيع مراجعة مهام الآخرين (مراجِع)
      </label>
      <div className="flex justify-end"><SubmitButton pendingText="جارٍ الإنشاء…">إنشاء رابط الدعوة</SubmitButton></div>
    </form>
  );
}

function useRun() {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(initialState);
  return { pending, state, run: (fn: () => Promise<ActionState>) => start(async () => setState(await fn())) };
}

export function MemberControls({ id, canReview, status }: { id: string; canReview: boolean; status: "active" | "suspended" }) {
  const { pending, state, run } = useRun();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex min-h-10 items-center gap-2 text-xs text-muted">
        <input type="checkbox" defaultChecked={canReview} disabled={pending} onChange={(e) => run(() => setMemberFlags(id, { can_review: e.target.checked }))} className="size-4 accent-[var(--accent)]" />
        مراجِع
      </label>
      {status === "active" ? (
        <button type="button" disabled={pending} onClick={() => confirm("إيقاف هذا الحساب؟ سيفقد الوصول فورًا.") && run(() => setMemberFlags(id, { status: "suspended" }))} className="min-h-10 rounded-full border border-danger/40 px-3 text-xs text-danger hover:bg-danger-wash">إيقاف</button>
      ) : (
        <button type="button" disabled={pending} onClick={() => run(() => setMemberFlags(id, { status: "active" }))} className="min-h-10 rounded-full border border-line-strong px-3 text-xs hover:border-accent">تفعيل</button>
      )}
      {state.message && !state.ok && <span className="text-xs text-danger">{state.message}</span>}
    </div>
  );
}

export function RevokeInvite({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <button type="button" disabled={pending} onClick={() => run(() => revokeInvite(id))} className="min-h-10 rounded-full px-3 text-xs text-muted hover:text-danger">إلغاء</button>
  );
}
