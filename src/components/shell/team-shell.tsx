import type { ReactNode } from "react";
import { Bell, CalendarDays, CircleUserRound, ListChecks, Sun, TrendingUp } from "lucide-react";
import { BrandLockup, BrandMark } from "@/components/ui/brand";

// Team navigation from master prompt §07/§22. No owner/finance entries exist here at all.
const TEAM_NAV = [
  { label: "يومي", icon: Sun, href: "/mockups/team/my-day" },
  { label: "مهامي", icon: ListChecks, href: "#" },
  { label: "التقويم", icon: CalendarDays, href: "#" },
  { label: "الإشعارات", icon: Bell, href: "#", badge: 1 },
  { label: "أدائي", icon: TrendingUp, href: "#", desktopOnly: true },
  { label: "حسابي", icon: CircleUserRound, href: "#" },
];

export function TeamShell({ active, children }: { active: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100dvh-29px)]">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-e border-line bg-ink px-3 lg:flex">
        <div className="flex h-16 items-center px-1"><BrandLockup /></div>
        <ul className="mt-4 space-y-0.5">
          {TEAM_NAV.map((it) => (
            <li key={it.label}>
              <a
                href={it.href}
                aria-current={it.label === active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm ${
                  it.label === active ? "bg-graphite-soft text-offwhite" : "text-muted hover:bg-graphite hover:text-offwhite"
                }`}
              >
                <it.icon className={`size-[18px] ${it.label === active ? "text-accent" : ""}`} />
                <span className="flex-1">{it.label}</span>
                {it.badge && <span className="num rounded-full bg-accent px-1.5 text-[0.6875rem] font-semibold text-accent-ink">{it.badge}</span>}
              </a>
            </li>
          ))}
        </ul>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-line px-4 lg:hidden">
          <BrandMark size={28} />
          <div className="flex size-9 items-center justify-center rounded-full bg-graphite-hard text-sm font-semibold">ع</div>
        </header>
        <main className="flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-10">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-ink pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="تنقل الفريق">
        {TEAM_NAV.filter((x) => !x.desktopOnly).map((x) => (
          <a key={x.label} href={x.href} className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] ${x.label === active ? "text-accent" : "text-muted"}`}>
            <x.icon className="size-5" />
            {x.label}
            {x.badge && <span className="absolute top-3 start-[calc(50%+6px)] size-2 rounded-full bg-accent" />}
          </a>
        ))}
      </nav>
    </div>
  );
}
