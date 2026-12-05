import { TASK_PRIORITY_LABEL, TASK_STATUS_LABEL, type TaskPriority, type TaskStatus } from "@/lib/domain/task";

const statusTone: Record<TaskStatus, string> = {
  todo: "bg-graphite-hard text-muted",
  in_progress: "bg-info-wash text-info",
  in_review: "bg-accent-wash text-accent",
  revisions_required: "bg-warning-wash text-warning",
  approved: "bg-success-wash text-success",
  delivered: "bg-success-wash text-success",
  blocked: "bg-danger-wash text-danger",
  cancelled: "bg-graphite-hard text-dim line-through",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[status]}`}>
      {TASK_STATUS_LABEL[status]}
    </span>
  );
}

export function OverdueBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-danger-wash px-2.5 py-0.5 text-xs font-medium text-danger">
      <span className="size-1.5 rounded-full bg-danger" aria-hidden />
      متأخرة
    </span>
  );
}

const priorityTone: Record<TaskPriority, string> = {
  low: "text-dim",
  normal: "text-muted",
  high: "text-warning",
  urgent: "text-danger",
};

export function PriorityLabel({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${priorityTone[priority]}`}>
      <span className="flex gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-2.5 w-1 rounded-full ${
              i < { low: 1, normal: 1, high: 2, urgent: 3 }[priority] ? "bg-current" : "bg-graphite-hard"
            }`}
          />
        ))}
      </span>
      {TASK_PRIORITY_LABEL[priority]}
    </span>
  );
}

export function DemoTag() {
  return (
    <span className="num rounded-full border border-warning/40 px-2 py-0.5 text-[0.625rem] font-semibold tracking-[0.18em] text-warning" dir="ltr">
      DEMO
    </span>
  );
}
