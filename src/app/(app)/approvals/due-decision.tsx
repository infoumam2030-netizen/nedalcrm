"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { initialState } from "@/lib/action-state";
import { decideDueRequest } from "./actions";

export function DueDecision({ requestId }: { requestId: string }) {
  const [state, action] = useActionState(decideDueRequest.bind(null, requestId), initialState);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="mt-3 space-y-2">
      <FormMessage state={state} />
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="excused" className="size-5 accent-[var(--accent)]" />
        التأخير ليس مسؤولية الموظف (لا يؤثر على تقييمه)
      </label>
      <input name="note" placeholder="ملاحظة (اختياري)" maxLength={2000} className="min-h-11 w-full rounded-xl border border-line bg-graphite px-4 text-sm" />
      <div className="flex gap-2">
        <SubmitButton name="decision" value="approve" pendingText="…">موافقة</SubmitButton>
        <SubmitButton name="decision" value="reject" variant="outline" pendingText="…">رفض</SubmitButton>
      </div>
    </form>
  );
}
