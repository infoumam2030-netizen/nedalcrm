"use client";

import { useFormStatus } from "react-dom";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { ActionState } from "@/lib/action-state";

export const inputClass =
  "mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-ink px-4 text-base text-offwhite placeholder:text-dim focus:border-accent focus:outline-none aria-[invalid=true]:border-danger";

export function Field({
  label, name, required, error, hint, children,
}: { label: string; name: string; required?: boolean; error?: string[]; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm">
        {label} {required && <span className="text-accent">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-dim">{hint}</p>}
      {error?.map((e) => (
        <p key={e} id={`${name}-error`} className="mt-1 text-xs text-danger">{e}</p>
      ))}
    </div>
  );
}

export function TextInput({ state, name, ...rest }: { state?: ActionState; name: string } & InputHTMLAttributes<HTMLInputElement>) {
  const err = state?.fieldErrors?.[name];
  return (
    <input
      id={name}
      name={name}
      defaultValue={state?.values?.[name] ?? (rest.defaultValue as string | undefined)}
      aria-invalid={err ? true : undefined}
      aria-describedby={err ? `${name}-error` : undefined}
      className={inputClass}
      {...rest}
      key={state?.values?.[name] ?? "init"}
    />
  );
}

export function TextArea({ state, name, ...rest }: { state?: ActionState; name: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const err = state?.fieldErrors?.[name];
  return (
    <textarea
      id={name}
      name={name}
      defaultValue={state?.values?.[name] ?? (rest.defaultValue as string | undefined)}
      aria-invalid={err ? true : undefined}
      className={`${inputClass} min-h-28 py-3 leading-relaxed`}
      {...rest}
      key={state?.values?.[name] ?? "init"}
    />
  );
}

export function Select({ state, name, children, ...rest }: { state?: ActionState; name: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  const err = state?.fieldErrors?.[name];
  return (
    <select
      id={name}
      name={name}
      defaultValue={state?.values?.[name] ?? (rest.defaultValue as string | undefined)}
      aria-invalid={err ? true : undefined}
      className={inputClass}
      {...rest}
      key={state?.values?.[name] ?? "init"}
    >
      {children}
    </select>
  );
}

const variants = {
  accent: "btn-shine bg-accent text-accent-ink hover:brightness-105",
  outline: "border border-line-strong text-offwhite hover:border-accent hover:text-accent",
  ghost: "text-muted hover:bg-graphite-soft hover:text-offwhite",
  danger: "border border-danger/40 text-danger hover:bg-danger-wash",
};

export function SubmitButton({
  children, variant = "accent", className = "", pendingText = "جارٍ الحفظ…", name, value,
}: { children: ReactNode; variant?: keyof typeof variants; className?: string; pendingText?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background,color,border,filter] duration-200 disabled:cursor-wait disabled:opacity-60 ${variants[variant]} ${className}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-xl px-4 py-3 text-sm ${state.ok ? "bg-success-wash text-success" : "bg-danger-wash text-danger"}`}>
      {state.message}
    </p>
  );
}
