import Link from "next/link";
import { DemoTag, OverdueBadge, PriorityLabel, StatusBadge } from "@/components/ui/badges";
import { TASK_STATUS_LABEL, type TaskStatus } from "@/lib/domain/task";
import { formatDate, formatTime, relativeDue } from "@/lib/time/riyadh";
import type { TaskRow } from "@/server/data";

function Due({ t, now }: { t: TaskRow; now: Date }) {
  const due = new Date(t.due_at);
  const closed = ["approved", "delivered", "cancelled"].includes(t.status);
  const rel = relativeDue(due, now);
  return (
    <span className="text-xs text-muted">
      <span className="num">{formatDate(due, { day: "numeric", month: "short" })} · {formatTime(due)}</span>
      {!closed && <span className={`ms-2 ${t.is_overdue ? "text-danger" : "text-dim"}`}>{rel.text}</span>}
    </span>
  );
}

export function TaskList({ tasks, now, showAssignee = true }: { tasks: TaskRow[]; now: Date; showAssignee?: boolean }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-ink">
      {tasks.map((t) => (
        <li key={t.id}>
          <Link href={`/tasks/${t.id}`} className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-graphite-soft sm:flex-row sm:items-center sm:gap-4 sm:px-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="num text-xs text-dim" dir="ltr">#{t.number}</span>
                <span className="truncate font-medium">{t.title}</span>
                {t.is_demo && <DemoTag />}
              </div>
              <p className="mt-0.5 truncate text-xs text-muted">
                {t.client_name}
                {showAssignee && <> · {t.assignee_name}</>}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <PriorityLabel priority={t.priority} />
              <StatusBadge status={t.status} />
              {t.is_overdue && <OverdueBadge />}
              <Due t={t} now={now} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const BOARD: TaskStatus[] = ["todo", "in_progress", "blocked", "in_review", "revisions_required", "approved", "delivered"];

export function TaskBoard({ tasks, now }: { tasks: TaskRow[]; now: Date }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="flex min-w-max gap-3">
        {BOARD.map((s) => {
          const col = tasks.filter((t) => t.status === s);
          return (
            <section key={s} className="w-72 shrink-0 rounded-2xl border border-line bg-ink p-3">
              <h3 className="mb-3 flex items-center justify-between px-1 text-sm font-medium">
                {TASK_STATUS_LABEL[s]} <span className="num text-xs text-dim">{col.length}</span>
              </h3>
              <ul className="space-y-2">
                {col.map((t) => (
                  <li key={t.id}>
                    <Link href={`/tasks/${t.id}`} className="block rounded-xl border border-line bg-graphite p-3 hover:border-line-strong">
                      <p className="text-sm font-medium leading-snug">{t.title}</p>
                      <p className="mt-1 text-xs text-muted">{t.client_name} · {t.assignee_name}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <PriorityLabel priority={t.priority} />
                        {t.is_overdue && <OverdueBadge />}
                        {t.is_demo && <DemoTag />}
                      </div>
                      <div className="mt-1.5"><Due t={t} now={now} /></div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
