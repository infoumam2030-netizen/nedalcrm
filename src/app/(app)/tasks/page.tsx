import Link from "next/link";
import { Plus } from "lucide-react";
import { TaskBoard, TaskList } from "@/components/tasks/task-list";
import { Empty, LinkButton, PageHeader } from "@/components/ui/page";
import { TASK_STATUSES, TASK_STATUS_LABEL, type TaskStatus } from "@/lib/domain/task";
import { requireUser } from "@/server/auth";
import { listClients, listPeople, listTasks, type TaskFilter } from "@/server/data";
import { requestNow } from "@/server/now";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const UUID = /^[0-9a-f-]{36}$/i;

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = one(sp.status);
  const view = one(sp.view) === "board" ? "board" : "list";
  const filter: TaskFilter = {
    status: (["open", "overdue", ...TASK_STATUSES] as string[]).includes(status) ? (status as TaskFilter["status"]) : status === "all" ? undefined : "open",
    clientId: UUID.test(one(sp.client)) ? one(sp.client) : undefined,
    assigneeId: UUID.test(one(sp.assignee)) ? one(sp.assignee) : undefined,
    q: one(sp.q).slice(0, 100) || undefined,
  };
  if (view === "board" && !status) filter.status = undefined;
  const isOwner = user.role === "owner";
  const [tasks, clients, people, now] = await Promise.all([
    listTasks(filter),
    isOwner ? listClients() : Promise.resolve([]),
    isOwner ? listPeople() : Promise.resolve([]),
    requestNow(),
  ]);

  const qs = (patch: Record<string, string>) => {
    const p = new URLSearchParams();
    const merged = { status, view, client: one(sp.client), assignee: one(sp.assignee), q: one(sp.q), ...patch };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "view" && v === "list")) p.set(k, v);
    const s = p.toString();
    return s ? `/tasks?${s}` : "/tasks";
  };

  return (
    <>
      <PageHeader
        title={isOwner ? "المشاريع والمهام" : "مهامي"}
        hint={`${tasks.length} مهمة`}
        actions={isOwner && <LinkButton href="/tasks/new" variant="accent"><Plus className="size-4" aria-hidden /> مهمة جديدة</LinkButton>}
      />

      <form className="mb-4 flex flex-wrap items-end gap-2" action="/tasks">
        <input type="hidden" name="view" value={view} />
        <input name="q" defaultValue={one(sp.q)} placeholder="بحث في العناوين" className="min-h-11 w-full rounded-full border border-line bg-ink px-4 text-sm sm:w-56" />
        <select name="status" defaultValue={status || (view === "board" ? "all" : "open")} className="min-h-11 rounded-full border border-line bg-ink px-4 text-sm">
          <option value="open">المفتوحة</option>
          <option value="overdue">المتأخرة</option>
          <option value="all">الكل</option>
          {TASK_STATUSES.map((s) => <option key={s} value={s}>{TASK_STATUS_LABEL[s as TaskStatus]}</option>)}
        </select>
        {isOwner && (
          <>
            <select name="client" defaultValue={one(sp.client)} className="min-h-11 rounded-full border border-line bg-ink px-4 text-sm">
              <option value="">كل العملاء</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select name="assignee" defaultValue={one(sp.assignee)} className="min-h-11 rounded-full border border-line bg-ink px-4 text-sm">
              <option value="">كل الفريق</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </>
        )}
        <button className="min-h-11 rounded-full border border-line-strong px-5 text-sm hover:border-accent hover:text-accent">تطبيق</button>
        <div className="ms-auto flex rounded-full border border-line p-1 text-sm" role="group" aria-label="طريقة العرض">
          <Link href={qs({ view: "list" })} aria-current={view === "list" ? "page" : undefined} className="rounded-full px-4 py-1.5 aria-[current=page]:bg-graphite-hard">قائمة</Link>
          <Link href={qs({ view: "board" })} aria-current={view === "board" ? "page" : undefined} className="rounded-full px-4 py-1.5 aria-[current=page]:bg-graphite-hard">لوحة</Link>
        </div>
      </form>

      {tasks.length === 0 ? (
        <Empty
          title="لا توجد مهام هنا"
          hint={isOwner ? "أنشئ مهمة وأسندها لأحد أعضاء الفريق." : "عندما يُسند إليك المدير مهمة ستظهر هنا."}
          action={isOwner && <LinkButton href="/tasks/new" variant="accent">مهمة جديدة</LinkButton>}
        />
      ) : view === "board" ? (
        <TaskBoard tasks={tasks} now={now} />
      ) : (
        <TaskList tasks={tasks} now={now} showAssignee={isOwner} />
      )}
    </>
  );
}
