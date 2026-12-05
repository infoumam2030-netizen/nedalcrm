import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, hint, actions }: { title: string; hint?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, tone = "default", href }: { label: string; value: ReactNode; tone?: "default" | "danger" | "accent" | "warning"; href?: string }) {
  const color = { default: "text-offwhite", danger: "text-danger", accent: "text-accent", warning: "text-warning" }[tone];
  const body = (
    <>
      <p className="label">{label}</p>
      <p className={`num mt-2 text-3xl font-semibold ${color}`}>{value}</p>
    </>
  );
  const cls = "block rounded-2xl border border-line bg-ink p-5 transition-colors hover:border-line-strong";
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function LinkButton({ href, children, variant = "outline" }: { href: string; children: ReactNode; variant?: "accent" | "outline" | "ghost" }) {
  const v = {
    accent: "btn-shine bg-accent text-accent-ink hover:brightness-105",
    outline: "border border-line-strong text-offwhite hover:border-accent hover:text-accent",
    ghost: "text-muted hover:bg-graphite-soft hover:text-offwhite",
  }[variant];
  return <Link href={href} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors ${v}`}>{children}</Link>;
}
