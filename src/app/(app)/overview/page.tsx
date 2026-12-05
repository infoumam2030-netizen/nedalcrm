import Link from "next/link";
import { Plus } from "lucide-react";
import { TaskList } from "@/components/tasks/task-list";
import { Card, SectionTitle } from "@/components/ui/card";
import { DemoTag } from "@/components/ui/badges";
import { LinkButton, PageHeader, Stat } from "@/components/ui/page";
import { activityLabel } from "@/lib/domain/activity";
import { formatDate, greeting, riyadhDateKey } from "@/lib/time/riyadh";
import { requireOwner } from "@/server/auth";
import { listTasks } from "@/server/data";
import { requestNow } from "@/server/now";
import { approvalCount } from "@/server/queries";
import { createClient } from "@/server/supabase";

export default async function OverviewPage() {
  const user = await requireOwner();
  const now = await requestNow();
  const supabase = await createClient();
  const in30 = riyadhDateKey(new Date(now.getTime() + 30 * 86400000));
  const [open, approvals, renewals, recent] = await Promise.all([
    listTasks({ status: "open" }),
    approvalCount(user),
    supabase.from("clients").select("id, name, renewal_date, is_demo").is("deleted_at", null)
      .not("status", "in", "(ended,archived)").gte("renewal_date", riyadhDateKey(now)).lte("renewal_date", in30).order("renewal_date"),
    supabase.from("activity_logs").select("id, action, created_at, actor:profiles!activity_logs_actor_id_fkey(full_name)").order("created_at", { ascending: false }).limit(8),
  ]);

  const today = riyadhDateKey(now);
  const overdue = open.filter((t) => t.is_overdue);
  const dueToday = open.filter((t) => !t.is_overdue && riyadhDateKey(new Date(t.due_at)) === today);
  const inReview = open.filter((t) => t.status === "in_review");
  const blocked = open.filter((t) => t.status === "blocked");

  const load = new Map<string, { name: string; open: number; late: number }>();
  for (const t of open) {
    const e = load.get(t.assignee_id) ?? { name: t.assignee_name, open: 0, late: 0 };
    e.open++; if (t.is_overdue) e.late++;
    load.set(t.assignee_id, e);
  }
  const first = user.fullName.split(" ")[0];

  return (
    <>
      <PageHeader
        title={`${greeting(now)}، ${first}`}
        hint={formatDate(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={<LinkButton href="/tasks/new" variant="accent"><Plus className="size-4" aria-hidden /> مهمة جديدة</LinkButton>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="بانتظار قرارك" value={approvals} tone={approvals ? "accent" : "default"} href="/approvals" />
        <Stat label="متأخرة" value={overdue.length} tone={overdue.length ? "danger" : "default"} href="/tasks?status=overdue" />
        <Stat label="تستحق اليوم" value={dueToday.length} tone={dueToday.length ? "warning" : "default"} href="/tasks" />
        <Stat label="مفتوحة" value={open.length} href="/tasks" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          {overdue.length > 0 && (
            <section>
              <h2 className="mb-3 text-base font-semibold text-danger">مهام متأخرة</h2>
              <TaskList tasks={overdue.slice(0, 8)} now={now} />
            </section>
          )}
          {(inReview.length > 0 || blocked.length > 0) && (
            <section>
              <h2 className="mb-3 text-base font-semibold">تحتاج انتباهك</h2>
              <TaskList tasks={[...blocked, ...inReview].slice(0, 8)} now={now} />
            </section>
          )}
          {dueToday.length > 0 && (
            <section>
              <h2 className="mb-3 text-base font-semibold">تستحق اليوم</h2>
              <TaskList tasks={dueToday} now={now} />
            </section>
          )}
          {open.length === 0 && (
            <Card className="p-6 text-sm text-muted">
              لا توجد مهام مفتوحة. ابدأ بإضافة <Link href="/clients" className="text-accent">عميل</Link> ثم <Link href="/team" className="text-accent">ادعُ فريقك</Link> وأنشئ أول مهمة.
              يمكنك أيضًا تجربة النظام عبر <Link href="/settings" className="text-accent">البيانات التجريبية</Link>.
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <SectionTitle title="حمل الفريق" hint="المهام المفتوحة لكل شخص" />
            <ul className="space-y-2 px-5 pb-5 text-sm">
              {[...load.entries()].sort((a, b) => b[1].open - a[1].open).map(([id, e]) => (
                <li key={id} className="flex items-center justify-between gap-2">
                  <Link href={`/tasks?assignee=${id}`} className="truncate hover:text-accent">{e.name}</Link>
                  <span className="num text-muted">{e.open}{e.late ? <span className="text-danger"> · {e.late} متأخرة</span> : null}</span>
                </li>
              ))}
              {load.size === 0 && <li className="text-dim">—</li>}
            </ul>
          </Card>
          <Card>
            <SectionTitle title="تجديدات خلال 30 يومًا" />
            <ul className="space-y-2 px-5 pb-5 text-sm">
              {(renewals.data ?? []).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2">
                  <Link href={`/clients/${c.id}`} className="flex items-center gap-2 truncate hover:text-accent">{c.name} {c.is_demo && <DemoTag />}</Link>
                  <span className="num text-xs text-muted">{formatDate(new Date(`${c.renewal_date}T12:00:00+03:00`), { day: "numeric", month: "short" })}</span>
                </li>
              ))}
              {(renewals.data ?? []).length === 0 && <li className="text-dim">لا توجد تجديدات قريبة.</li>}
            </ul>
          </Card>
          <Card>
            <SectionTitle title="آخر النشاط" />
            <ul className="space-y-2 px-5 pb-5 text-xs">
              {((recent.data ?? []) as unknown as { id: number; action: string; created_at: string; actor: { full_name: string } | null }[]).map((l) => (
                <li key={l.id} className="text-muted"><span className="text-offwhite">{l.actor?.full_name ?? "النظام"}</span> {activityLabel(l.action)}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
