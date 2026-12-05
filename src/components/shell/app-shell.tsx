"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, BriefcaseBusiness, Building2, CalendarDays, CheckCheck, ChevronsRight, CircleUserRound, FileText, Gauge,
  LayoutGrid, ListChecks, LogOut, Menu, Search, Settings, Sparkles, Sun, TrendingUp, Users, Wallet, X, type LucideIcon,
} from "lucide-react";
import { BrandLockup, BrandMark } from "@/components/ui/brand";

type Item = { label: string; icon: LucideIcon; href: string; phase?: number; badge?: number; mobile?: boolean };
type Group = { title?: string; items: Item[] };

export type ShellUser = { fullName: string; role: "owner" | "member"; canReview: boolean };
export type ShellCounts = { approvals: number; unread: number };

function navFor(user: ShellUser, c: ShellCounts): Group[] {
  if (user.role === "owner") {
    return [
      { title: "الرئيسية", items: [
        { label: "نظرة عامة", icon: Gauge, href: "/overview", mobile: true },
        { label: "مركز الموافقات", icon: CheckCheck, href: "/approvals", badge: c.approvals, mobile: true },
      ]},
      { title: "إدارة العمل", items: [
        { label: "العملاء", icon: Building2, href: "/clients", mobile: true },
        { label: "المشاريع والمهام", icon: ListChecks, href: "/tasks", mobile: true },
        { label: "تقويم المحتوى", icon: CalendarDays, href: "#", phase: 2 },
        { label: "الفريق", icon: Users, href: "/team" },
      ]},
      { title: "إدارة الأعمال", items: [
        { label: "المبيعات والصفقات", icon: BriefcaseBusiness, href: "#", phase: 3 },
        { label: "الإدارة المالية", icon: Wallet, href: "#", phase: 3 },
        { label: "الخدمات وعروض الأسعار", icon: FileText, href: "#", phase: 3 },
      ]},
      { title: "الرقابة", items: [
        { label: "الأداء", icon: TrendingUp, href: "/performance" },
        { label: "التقارير", icon: LayoutGrid, href: "#", phase: 4 },
        { label: "المساعد الذكي", icon: Sparkles, href: "#", phase: 4 },
      ]},
      { title: "النظام", items: [{ label: "الإعدادات", icon: Settings, href: "/settings" }] },
    ];
  }
  const items: Item[] = [
    { label: "يومي", icon: Sun, href: "/my-day", mobile: true },
    { label: "مهامي", icon: ListChecks, href: "/tasks", mobile: true },
    { label: "التقويم", icon: CalendarDays, href: "/calendar", mobile: true },
    { label: "الإشعارات", icon: Bell, href: "/notifications", badge: c.unread, mobile: true },
    { label: "أدائي", icon: TrendingUp, href: "/performance" },
    { label: "حسابي", icon: CircleUserRound, href: "/account", mobile: true },
  ];
  if (user.canReview) items.splice(2, 0, { label: "المراجعات", icon: CheckCheck, href: "/approvals", badge: c.approvals });
  return [{ items }];
}

function isActive(path: string, href: string) {
  return href !== "#" && (path === href || path.startsWith(href + "/"));
}

function NavList({ groups, path, compact }: { groups: Group[]; path: string; compact: boolean }) {
return (
  <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="القائمة الرئيسية">
    {groups.map((g, gi) => (
      <div key={g.title ?? gi} className="mt-4">
        {g.title && !compact && <div className="label px-3 pb-1.5">{g.title}</div>}
        <ul className="space-y-0.5">
          {g.items.map((it) => {
            const on = isActive(path, it.href);
            const disabled = !!it.phase;
            return (
              <li key={it.label}>
                <Link
                  href={disabled ? "#" : it.href}
                  onClick={disabled ? (e) => e.preventDefault() : undefined}
                  aria-disabled={disabled || undefined}
                  aria-current={on ? "page" : undefined}
                  title={compact ? it.label : disabled ? `المرحلة ${it.phase}` : undefined}
                  className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                    on ? "bg-graphite-soft text-offwhite" : disabled ? "cursor-not-allowed text-dim" : "text-muted hover:bg-graphite hover:text-offwhite"
                  }`}
                >
                  <it.icon className={`size-[18px] shrink-0 ${on ? "text-accent" : ""}`} />
                  {!compact && <span className="flex-1 truncate">{it.label}</span>}
                  {!compact && !!it.badge && (
                    <span className="num rounded-full bg-accent px-1.5 text-[0.6875rem] font-semibold text-accent-ink">{it.badge}</span>
                  )}
                  {!compact && disabled && <span className="num rounded-full border border-line px-1.5 text-[0.625rem] text-dim">P{it.phase}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    ))}
  </nav>
);
}

export function AppShell({ user, counts, children }: { user: ShellUser; counts: ShellCounts; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  // The drawer closes on navigation: it is open only for the path it was opened on.
  const [drawerAt, setDrawerAt] = useState<string | null>(null);
  const drawer = drawerAt === path;
  const setDrawer = (open: boolean) => setDrawerAt(open ? path : null);
  const groups = navFor(user, counts);
  const all = groups.flatMap((g) => g.items);
  const mobileItems = user.role === "owner"
    ? [...all.filter((i) => i.mobile).slice(0, 4), { label: "المزيد", icon: Menu, href: "#more" } as Item]
    : all.filter((i) => i.mobile).slice(0, 5);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);


  return (
    <div className="flex min-h-dvh">
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-line bg-ink transition-[width] duration-300 ease-premium lg:flex ${collapsed ? "w-[72px]" : "w-64"}`}>
        <Link href="/" className="flex h-16 items-center px-4">{collapsed ? <BrandMark size={32} /> : <BrandLockup />}</Link>
        <NavList groups={groups} path={path} compact={collapsed} />
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="m-3 flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm text-muted hover:bg-graphite hover:text-offwhite"
          aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}
        >
          <ChevronsRight className={`size-[18px] transition-transform ${collapsed ? "rotate-180" : ""}`} />
          {!collapsed && "طي القائمة"}
        </button>
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-void/70" aria-label="إغلاق" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 start-0 flex w-72 flex-col border-e border-line bg-ink">
            <div className="flex h-16 items-center justify-between px-4">
              <BrandLockup />
              <button onClick={() => setDrawer(false)} className="flex size-10 items-center justify-center rounded-full text-muted" aria-label="إغلاق"><X className="size-5" /></button>
            </div>
            <NavList groups={groups} path={path} compact={false} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-void/95 px-4 backdrop-blur-sm sm:px-6">
          {user.role === "owner" && (
            <button onClick={() => setDrawer(true)} className="flex size-10 items-center justify-center rounded-full text-muted hover:text-offwhite lg:hidden" aria-label="القائمة">
              <Menu className="size-5" />
            </button>
          )}
          <Link href="/" className="lg:hidden"><BrandMark size={28} /></Link>
          <Link href="/search" className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-ink px-4 text-sm text-dim hover:border-line-strong sm:max-w-sm">
            <Search className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">بحث…</span>
            <kbd className="num hidden rounded border border-line px-1.5 text-[0.625rem] text-muted sm:inline" dir="ltr">Ctrl K</kbd>
          </Link>
          <div className="ms-auto flex items-center gap-1">
            <Link href="/notifications" className="relative flex size-10 items-center justify-center rounded-full text-muted hover:text-offwhite" aria-label={`الإشعارات${counts.unread ? ` (${counts.unread} غير مقروءة)` : ""}`}>
              <Bell className="size-5" />
              {counts.unread > 0 && <span className="absolute top-2 end-2 size-2 rounded-full bg-accent" />}
            </Link>
            <Link href="/account" className="flex size-9 items-center justify-center rounded-full bg-graphite-hard text-sm font-semibold" title={user.fullName} aria-label="حسابي">
              {user.fullName.trim().charAt(0)}
            </Link>
            <form action="/logout" method="post" className="hidden lg:block">
              <button className="flex size-10 items-center justify-center rounded-full text-muted hover:text-offwhite" aria-label="تسجيل الخروج" title="تسجيل الخروج">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </header>
        <main className="flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="تنقل سريع">
        {mobileItems.map((x) => {
          const on = isActive(path, x.href);
          const more = x.href === "#more";
          return (
            <Link
              key={x.label}
              href={more ? "#" : x.href}
              onClick={more ? (e) => { e.preventDefault(); setDrawer(true); } : undefined}
              role={more ? "button" : undefined}
              aria-current={on ? "page" : undefined}
              className={`relative flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 text-[0.6875rem] ${on ? "text-accent" : "text-muted"}`}
            >
              <x.icon className="size-5" />
              <span className="max-w-full truncate px-1">{x.label === "مركز الموافقات" ? "الموافقات" : x.label === "المشاريع والمهام" ? "المهام" : x.label}</span>
              {!!x.badge && <span className="absolute top-3 start-[calc(50%+6px)] size-2 rounded-full bg-accent" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
