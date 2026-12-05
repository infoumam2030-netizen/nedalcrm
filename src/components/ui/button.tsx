import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "accent" | "ghost" | "outline" | "danger";
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background,color,border,filter] duration-200 disabled:cursor-not-allowed disabled:opacity-50";
const variants: Record<Variant, string> = {
  accent: "btn-shine bg-accent text-accent-ink hover:brightness-105",
  outline: "border border-line-strong text-offwhite hover:border-accent hover:text-accent",
  ghost: "text-muted hover:bg-graphite-soft hover:text-offwhite",
  danger: "border border-danger/40 text-danger hover:bg-danger-wash",
};

export function Button({
  variant = "outline",
  className = "",
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; children: ReactNode }) {
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
