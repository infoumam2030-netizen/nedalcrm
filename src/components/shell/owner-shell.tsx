"use client";

import { useState, type ReactNode } from "react";
import {
  Bell, BriefcaseBusiness, Building2, CalendarDays, CheckCheck, ChevronsRight, FileText, Gauge,
  LayoutGrid, ListChecks, Menu, Search, Settings, Sparkles, Users, Wallet, type LucideIcon,
} from "lucide-react";
import { BrandLockup, BrandMark } from "@/components/ui/brand";

type Item = { label: string; icon: LucideIcon; href: string; phase?: number; badge?: number };
type Group = { title: string; items: Item[] };

// Navigation structure from master prompt §22. Items from later phases are
// shown disabled with their phase so nothing unfinished looks functional.
export const OWNER_NAV: Group[] = [
  { title: "الرئيسية", items: [
    { label: "نظرة عامة", icon: Gauge, href: "/mockups/owner" },
    { label: "مركز الموافقات", icon: CheckCheck, href: "/mockups/approvals", badge: 2 },
  ]},
  { title: "إدارة العمل", items: [
    { label: "العملاء", icon: Building2, href: "#" },
    { label: "المشاريع والمهام", icon: ListChecks, href: "/mockups/tasks" },
    { label: "تقويم المحتوى", icon: CalendarDays, href: "#", phase: 2 },
    { label: "الفريق", icon: Users, href: "#" },
  ]},
  { title: "إدارة الأعمال", items: [
    { label: "المبيعات والصفقات", icon: BriefcaseBusiness, href: "#", phase: 3 },
    { label: "الإدارة المالية", icon: Wallet, href: "#", phase: 3 },
    { label: "الخدمات وعروض الأسعار", icon: FileText, href: "#", phase: 3 },
  ]},
  { title: "الرقابة", items: [
    { label: "التقارير والأداء", icon: LayoutGrid, href: "#", phase: 4 },
    { label: "المساعد الذكي", icon: Sparkles, href: "#", phase: 4 },
  ]},
  { title: "النظام", items: [{ label: "الإعدادات", icon: Settings, href: "#" }] },
];

export function OwnerShell({ active, children }: { active: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="flex min-h-[calc(100dvh-29px)]">
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-line bg-ink transition-[width] duration-300 ease-premium lg:flex ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4">
          {collapsed ? <BrandMark size={32} /> : <BrandLockup />}
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="القائمة الرئيسية">
          {OWNER_NAV.map((g) => (
            <div key={g.title} className="mt-4">
              {!collapsed && <div className="label px-3 pb-1.5">{g.title}</div>}
              <ul className="space-y-0.5">
                {g.items.map((it) => {
                  const isActive = it.label === active;
                  const disabled = !!it.phase;
                  return (
                    <li key={it.label}>
                      <a
                        href={disabled ? undefined : it.href}
                        aria-disabled={disabled || undefined}
                        aria-current={isActive ? "page" : undefined}
                        title={collapsed ? it.label : undefined}
                        className={`group flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                          isActive
                            ? "bg-graphite-soft text-offwhite"
                            : disabled
                              ? "cursor-not-allowed text-dim"
                              : "text-muted hover:bg-graphite hover:text-offwhite"
                        }`}
                      >
                        <it.icon className={`size-[18px] shrink-0 ${isActive ? "text-accent" : ""}`} />
                        {!collapsed && <span className="flex-1 truncate">{it.label}</span>}
                        {!collapsed && it.badge && (
                          <span className="num rounded-full bg-accent px-1.5 text-[0.6875rem] font-semibold text-accent-ink">{it.badge}</span>
                        )}
                        {!collapsed && disabled && (
                          <span className="num rounded-full border border-line px-1.5 text-[0.625rem] text-dim">P{it.phase}</span>
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="m-3 flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm text-muted hover:bg-graphite hover:text-offwhite"
          aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}
        >
          <ChevronsRight className={`size-[18px] transition-transform ${collapsed ? "rotate-180" : ""}`} />
          {!collapsed && "طي القائمة"}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-void/95 px-4 backdrop-blur-sm sm:px-6">
          <button className="flex size-10 items-center justify-center rounded-full text-muted hover:text-offwhite lg:hidden" aria-label="القائمة">
            <Menu className="size-5" />
          </button>
          <div className="lg:hidden"><BrandMark size={28} /></div>
          <button className="flex h-10 flex-1 items-center gap-2 rounded-full border border-line bg-ink px-4 text-sm text-dim hover:border-line-strong sm:max-w-sm">
            <Search className="size-4" />
            <span className="min-w-0 flex-1 truncate text-start">بحث عن عميل، مهمة، عضو…</span>
            <kbd className="num hidden rounded border border-line px-1.5 text-[0.625rem] text-muted sm:inline" dir="ltr">Ctrl K</kbd>
          </button>
          <div className="ms-auto flex items-center gap-2">
            <button className="relative flex size-10 items-center justify-center rounded-full text-muted hover:text-offwhite" aria-label="الإشعارات">
              <Bell className="size-5" />
              <span className="absolute top-2 end-2 size-2 rounded-full bg-accent" />
            </button>
            <div className="flex size-9 items-center justify-center rounded-full bg-graphite-hard text-sm font-semibold">ن</div>
          </div>
        </header>
        <main className="flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      {/* Mobile bottom navigation (owner): the five most used destinations */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="تنقل سريع">
        {[
          { l: "نظرة عامة", i: Gauge, h: "/mockups/owner" },
          { l: "الموافقات", i: CheckCheck, h: "/mockups/approvals" },
          { l: "المهام", i: ListChecks, h: "/mockups/tasks" },
          { l: "العملاء", i: Building2, h: "#" },
          { l: "المزيد", i: Menu, h: "#" },
        ].map((x) => {
          const on = x.l === active || (active === "مركز الموافقات" && x.l === "الموافقات") || (active === "المشاريع والمهام" && x.l === "المهام");
          return (
            <a key={x.l} href={x.h} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] ${on ? "text-accent" : "text-muted"}`}>
              <x.i className="size-5" />
              {x.l}
            </a>
          );
        })}
      </nav>
    </div>
  );
}
