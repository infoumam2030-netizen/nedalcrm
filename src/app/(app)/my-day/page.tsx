import { TaskList } from "@/components/tasks/task-list";
import { Empty, PageHeader, Stat } from "@/components/ui/page";
import { formatDate, greeting, riyadhDateKey } from "@/lib/time/riyadh";
import { requireUser } from "@/server/auth";
import { listTasks, type TaskRow } from "@/server/data";
import { requestNow } from "@/server/now";

function Section({ title, list, tone, now }: { title: string; list: TaskRow[]; tone?: string; now: Date }) {
  if (!list.length) return null;
  return (
    <section>
      <h2 className={`mb-3 text-base font-semibold ${tone ?? ""}`}>{title} <span className="num text-muted">({list.length})</span></h2>
      <TaskList tasks={list} now={now} showAssignee={false} />
    </section>
  );
}

export default async function MyDayPage() {
  const user = await requireUser();
  const [tasks, now] = await Promise.all([listTasks({ status: "open", assigneeId: user.id }), requestNow()]);
  const today = riyadhDateKey(now);
  const week = riyadhDateKey(new Date(now.getTime() + 7 * 86400000));
  const revisions = tasks.filter((t) => t.status === "revisions_required");
  const overdue = tasks.filter((t) => t.is_overdue && t.status !== "revisions_required");
  const todayList = tasks.filter((t) => !t.is_overdue && t.status !== "revisions_required" && riyadhDateKey(new Date(t.due_at)) === today);
  const upcoming = tasks.filter((t) => !t.is_overdue && t.status !== "revisions_required" && riyadhDateKey(new Date(t.due_at)) > today && riyadhDateKey(new Date(t.due_at)) <= week);
  const inReview = tasks.filter((t) => t.status === "in_review");


  return (
    <>
      <PageHeader title={`${greeting(now)}، ${user.fullName.split(" ")[0]}`} hint={formatDate(now, { weekday: "long", day: "numeric", month: "long" })} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="اليوم" value={todayList.length} tone={todayList.length ? "accent" : "default"} />
        <Stat label="متأخرة" value={overdue.length} tone={overdue.length ? "danger" : "default"} />
        <Stat label="تحتاج تعديل" value={revisions.length} tone={revisions.length ? "warning" : "default"} />
        <Stat label="بانتظار المراجعة" value={inReview.length} />
      </div>
      <div className="space-y-8">
        <Section title="مطلوب تعديلها" list={revisions} tone="text-warning" now={now} />
        <Section title="متأخرة" list={overdue} tone="text-danger" now={now} />
        <Section title="تستحق اليوم" list={todayList} now={now} />
        <Section title="خلال 7 أيام" list={upcoming} now={now} />
        {tasks.length === 0 && <Empty title="لا توجد مهام مفتوحة" hint="يوم هادئ. عندما تُسند إليك مهمة ستظهر هنا مع إشعار." />}
      </div>
    </>
  );
}
