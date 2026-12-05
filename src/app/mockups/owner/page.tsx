import { connection } from "next/server";
import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft, CalendarClock, CheckCheck, Clock3, FileWarning, Hourglass, UserRoundX } from "lucide-react";
import { OwnerShell } from "@/components/shell/owner-shell";
import { Card, SectionTitle } from "@/components/ui/card";
import { DemoTag, OverdueBadge, StatusBadge } from "@/components/ui/badges";
import { demoTasks, DEMO_CLIENT } from "@/lib/mock/demo";
import { isOverdue } from "@/lib/domain/task";
import { formatDate, greeting, relativeDue } from "@/lib/time/riyadh";

export const metadata: Metadata = { title: "نظرة عامة" };

export default async function OwnerDashboardMock() {
  await connection(); // render per request: deadlines are relative to now
  const now = new Date();
  const tasks = demoTasks(now);
  const overdue = tasks.filter((t) => isOverdue(t, now));
  const inReview = tasks.filter((t) => t.status === "in_review");
  const dueToday = tasks.filter((t) => !isOverdue(t, now) && t.dueAt.getTime() - now.getTime() < 24 * 3600_000 && !["approved", "delivered", "cancelled"].includes(t.status));

  // Action Center: only things that need an owner decision (§06).
  const actions = [
    ...inReview.map((t) => ({ icon: CheckCheck, tone: "text-accent", title: `اعتماد: ${t.title}`, meta: `${t.client} · أرسلها ${t.assignee}`, cta: "مراجعة" })),
    { icon: CalendarClock, tone: "text-warning", title: "طلب تمديد موعد: تصوير الأكل", meta: "مطعم المثال · السبب: انتظار تجهيز المطبخ", cta: "قرار" },
    ...overdue.map((t) => ({ icon: AlertTriangle, tone: "text-danger", title: `مهمة متأخرة: ${t.title}`, meta: `${t.client} · ${relativeDue(t.dueAt, now).text}`, cta: "فتح" })),
    { icon: FileWarning, tone: "text-warning", title: "تجديد عقد قريب: مطعم المثال", meta: `التجديد ${formatDate(new Date(DEMO_CLIENT.renewal + "T00:00:00+03:00"), { day: "numeric", month: "long", year: "numeric" })}`, cta: "عرض", phase: 3 },
  ];

  const kpis = [
    { label: "مستحقة اليوم", value: dueToday.length, icon: Clock3 },
    { label: "متأخرة", value: overdue.length, icon: AlertTriangle, alert: overdue.length > 0 },
    { label: "بانتظار الاعتماد", value: inReview.length, icon: Hourglass },
    { label: "عملاء يحتاجون تدخل", value: 0, icon: UserRoundX },
  ];

  return (
    <OwnerShell active="نظرة عامة">
      <div className="mx-auto max-w-6xl animate-rise-in">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label">{formatDate(now, { weekday: "long", day: "numeric", month: "long" })}</p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">{greeting(now)}، نضال</h1>
          </div>
          <DemoTag />
        </div>

        {/* Compact KPI strip: numbers only, each links to its filtered list */}
        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
          {kpis.map((k) => (
            <a key={k.label} href="#" className="group bg-ink p-4 transition-colors hover:bg-graphite sm:p-5">
              <div className="flex items-center gap-2 text-xs text-muted">
                <k.icon className="size-4" />
                {k.label}
              </div>
              <div className={`num mt-2 text-3xl font-semibold ${k.alert ? "text-danger" : ""}`}>{k.value}</div>
            </a>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <SectionTitle title="يحتاج تدخلك الآن" hint="قرارات تنتظرك فقط — مرتبة حسب الأولوية" action={<span className="num text-sm text-muted">{actions.length}</span>} />
            <ul className="divide-y divide-line">
              {actions.map((a) => (
                <li key={a.title}>
                  <a href="#" className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-graphite">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-graphite-soft ${a.tone}`}>
                      <a.icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{a.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">{a.meta}</span>
                    </span>
                    {"phase" in a && a.phase ? (
                      <span className="num rounded-full border border-line px-2 py-0.5 text-[0.625rem] text-dim">P{a.phase}</span>
                    ) : null}
                    <span className="hidden items-center gap-1 text-xs text-accent sm:flex">
                      {a.cta}
                      <ArrowLeft className="size-3.5" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Card>

          <div className="space-y-6">
            <Card>
              <SectionTitle title="مهام اليوم والمتأخرة" />
              <ul className="divide-y divide-line">
                {[...overdue, ...dueToday].map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{t.title}</div>
                      <div className="mt-0.5 text-xs text-muted">{t.client} · {t.assignee}</div>
                    </div>
                    {isOverdue(t, now) ? <OverdueBadge /> : <StatusBadge status={t.status} />}
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <SectionTitle title="حمل الفريق" hint="هذا الأسبوع · من الساعات المقدرة للمهام النشطة" />
              <ul className="space-y-4 px-5 pb-5">
                {[{ n: "عضو فريق تجريبي", used: 17, cap: 40 }].map((m) => {
                  const pct = Math.round((m.used / m.cap) * 100);
                  return (
                    <li key={m.n}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span>{m.n}</span>
                        <span className="num text-xs text-muted" dir="ltr">{m.used}/{m.cap}h · {pct}%</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-graphite-hard">
                        <div className={`h-full rounded-full ${pct > 100 ? "bg-danger" : pct > 85 ? "bg-warning" : "bg-accent"}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>
        </div>
      </div>
    </OwnerShell>
  );
}
