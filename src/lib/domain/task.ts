/**
 * Task domain rules shared by UI, server and tests.
 * The database enforces the same status set (enum task_status) and the same
 * overdue rule (function public.task_is_overdue) — keep both in sync.
 */
export const TASK_STATUSES = [
  "todo",
  "in_progress",
  "in_review",
  "revisions_required",
  "approved",
  "delivered",
  "blocked",
  "cancelled",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "لم تبدأ",
  in_progress: "قيد التنفيذ",
  in_review: "جاهزة للمراجعة",
  revisions_required: "تحتاج تعديلات",
  approved: "تم الاعتماد",
  delivered: "تم التسليم",
  blocked: "متوقفة",
  cancelled: "ملغاة",
};

export const TASK_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: "منخفضة",
  normal: "عادية",
  high: "عالية",
  urgent: "عاجلة",
};

/** Statuses after which a task can no longer be "late". */
const CLOSED: ReadonlySet<TaskStatus> = new Set(["approved", "delivered", "cancelled"]);

/**
 * Overdue is computed, never chosen. A task is overdue when its due time has
 * passed and it has not reached an approved/delivered/cancelled state.
 * Note: a task sitting "in_review" past its due date IS overdue for the
 * business, but the employee's punctuality score uses submitted_at, not this
 * flag (see DATABASE_SCHEMA.md §Scoring inputs).
 */
export function isOverdue(task: { status: TaskStatus; dueAt: Date }, now: Date): boolean {
  if (CLOSED.has(task.status)) return false;
  return task.dueAt.getTime() < now.getTime();
}

/**
 * Allowed transitions and who may perform them. Mirrors the SQL function
 * public.task_transition_allowed. "assignee" = the assigned team member,
 * "reviewer" = task reviewer (or owner), "owner" = Owner role.
 */
export type Actor = "owner" | "reviewer" | "assignee";
export const TRANSITIONS: Record<TaskStatus, Partial<Record<TaskStatus, Actor[]>>> = {
  todo: { in_progress: ["assignee", "owner"], blocked: ["assignee", "owner"], cancelled: ["owner"] },
  in_progress: { in_review: ["assignee", "owner"], blocked: ["assignee", "owner"], cancelled: ["owner"] },
  in_review: {
    approved: ["reviewer", "owner"],
    revisions_required: ["reviewer", "owner"],
    cancelled: ["owner"],
  },
  revisions_required: { in_progress: ["assignee", "owner"], in_review: ["assignee", "owner"], cancelled: ["owner"] },
  approved: { delivered: ["owner", "reviewer"], revisions_required: ["owner"] },
  delivered: {},
  blocked: { in_progress: ["assignee", "owner"], todo: ["owner"], cancelled: ["owner"] },
  cancelled: { todo: ["owner"] },
};

export function canTransition(from: TaskStatus, to: TaskStatus, actors: Actor[]): boolean {
  const allowed = TRANSITIONS[from][to];
  return !!allowed && allowed.some((a) => actors.includes(a));
}
