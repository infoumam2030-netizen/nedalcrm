import { connection } from "next/server";
import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { TeamShell } from "@/components/shell/team-shell";
import { DemoTag, OverdueBadge, PriorityLabel, StatusBadge } from "@/components/ui/badges";
import { demoTasks, type DemoTask } from "@/lib/mock/demo";
import { isOverdue, TASK_PRIORITIES } from "@/lib/domain/task";
import { formatDate, formatTime, relativeDue } from "@/lib/time/riyadh";

export const metadata: Metadata = { title: "يومي" };

function TaskCard({ t, now }: { t: DemoTask; now: Date }) {
  const late = isOverdue(t, now);
  const rel = relativeDue(t.dueAt, now);
  return (
    <a href="/mockups/team/task" className="block rounded-2xl border border-line bg-ink p-4 transition-colors hover:border-line-strong active:bg-graphite">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-muted">{t.client} · {t.category}</div>
          <div className="mt-1 text-base font-medium">{t.title}</div>
        </div>
        <ChevronLeft className="mt-1 size-5 shrink-0 text-dim" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {late ? <OverdueBadge /> : <StatusBadge status={t.status} />}
        <PriorityLabel priority={t.priority} />
        <span className={`ms-auto text-xs ${late ? "text-danger" : "text-muted"}`}>
          {formatTime(t.dueAt)} · {rel.text}
        </span>
      </div>
    </a>
  );
}

export default async function MyDayMock() {
  await connection(); // render per request: deadlines are relative to now
  const now = new Date();
  const open = demoTasks(now).filter((t) => !["approved", "delivered", "cancelled"].includes(t.status));
  // Auto order: overdue first, then priority, then due time.
  const rank = (t: DemoTask) => [isOverdue(t, now) ? 0 : 1, -TASK_PRIORITIES.indexOf(t.priority), t.dueAt.getTime()];
  open.sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
    return 0;
  });
  const groups = [
    { title: "متأخرة", items: open.filter((t) => isOverdue(t, now)) },
    { title: "تحتاج تعديلات", items: open.filter((t) => t.status === "revisions_required" && !isOverdue(t, now)) },
    { title: "اليوم", items: open.filter((t) => !isOverdue(t, now) && t.status !== "in_review" && t.dueAt.getTime() - now.getTime() < 24 * 3600_000) },
    { title: "قادمة", items: open.filter((t) => !isOverdue(t, now) && t.status !== "in_review" && t.dueAt.getTime() - now.getTime() >= 24 * 3600_000) },
    { title: "بانتظار المراجعة", items: open.filter((t) => t.status === "in_review") },
  ].filter((g) => g.items.length);

  return (
    <TeamShell active="يومي">
      <div className="mx-auto max-w-2xl animate-rise-in">
        <div className="flex items-start justify-between">
          <div>
            <p className="label">{formatDate(now, { weekday: "long", day: "numeric", month: "long" })}</p>
            <h1 className="mt-1 text-2xl font-semibold">يومك</h1>
            <p className="mt-1 text-sm text-muted"><span className="num">{open.length}</span> مهام مفتوحة</p>
          </div>
          <DemoTag />
        </div>
        {groups.map((g) => (
          <section key={g.title} className="mt-7">
            <h2 className={`mb-3 flex items-center gap-2 text-sm font-semibold ${g.title === "متأخرة" ? "text-danger" : ""}`}>
              {g.title}
              <span className="num text-xs font-normal text-muted">{g.items.length}</span>
            </h2>
            <div className="space-y-3">
              {g.items.map((t) => <TaskCard key={t.id} t={t} now={now} />)}
            </div>
          </section>
        ))}
      </div>
    </TeamShell>
  );
}
