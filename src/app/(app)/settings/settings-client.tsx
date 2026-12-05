"use client";

import { useActionState, useState, useTransition } from "react";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { initialState, type ActionState } from "@/lib/action-state";
import { purgeDemo, saveWeights, seedDemo } from "./actions";

const LABELS: Record<string, string> = {
  w_completion: "إنجاز المهام", w_punctuality: "الالتزام بالمواعيد", w_quality: "جودة العمل", w_communication: "التواصل",
};

export function WeightsForm({ current }: { current: Record<string, number> }) {
  const [state, action] = useActionState(saveWeights, initialState);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid grid-cols-2 gap-3">
        {Object.entries(LABELS).map(([k, label]) => (
          <label key={k} className="text-sm">
            {label}
            <div className="mt-1.5 flex items-center gap-2">
              <input name={k} type="number" min={0} max={100} step={1} defaultValue={state.values?.[k] ?? current[k]} dir="ltr" className="min-h-11 w-full rounded-xl border border-line bg-graphite px-3 text-base" />
              <span className="text-muted">%</span>
            </div>
          </label>
        ))}
      </div>
      <div className="flex justify-end"><SubmitButton variant="outline">حفظ كنسخة جديدة</SubmitButton></div>
    </form>
  );
}

export function DemoControls({ hasDemo }: { hasDemo: boolean }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(initialState);
  return (
    <div className="space-y-3">
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        {!hasDemo && (
          <button type="button" disabled={pending} onClick={() => start(async () => setState(await seedDemo()))} className="min-h-11 rounded-full border border-line-strong px-5 text-sm hover:border-accent hover:text-accent disabled:opacity-60">
            إنشاء بيانات تجريبية
          </button>
        )}
        {hasDemo && (
          <button type="button" disabled={pending} onClick={() => confirm("حذف كل البيانات الموسومة DEMO نهائيًا؟") && start(async () => setState(await purgeDemo()))} className="min-h-11 rounded-full border border-danger/40 px-5 text-sm text-danger hover:bg-danger-wash disabled:opacity-60">
            حذف البيانات التجريبية
          </button>
        )}
      </div>
    </div>
  );
}
