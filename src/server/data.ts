import "server-only";
import type { TaskPriority, TaskStatus } from "@/lib/domain/task";
import { createClient } from "./supabase";

/** Row of the task_board view (RLS applies through security_invoker). */
export type TaskRow = {
  id: string;
  number: number;
  title: string;
  client_id: string;
  client_name: string;
  project_id: string | null;
  category_id: string | null;
  brief: string | null;
  assignee_id: string;
  assignee_name: string;
  reviewer_id: string | null;
  created_by: string;
  due_at: string;
  priority: TaskPriority;
  status: TaskStatus;
  estimated_hours: string | null;
  blocked_reason: string | null;
  blocked_note: string | null;
  started_at: string | null;
  submitted_at: string | null;
  first_submitted_at: string | null;
  approved_at: string | null;
  delivered_at: string | null;
  is_overdue: boolean;
  is_demo: boolean;
  version: number;
  created_at: string;
};

export type Person = { id: string; full_name: string; role: "owner" | "member"; can_review: boolean; status: "active" | "suspended"; job_title: string | null };
export type ClientLite = { id: string; name: string; status: string; is_demo: boolean };

export const TASK_COLUMNS =
  "id, number, title, client_id, client_name, project_id, category_id, brief, assignee_id, assignee_name, reviewer_id, created_by, due_at, priority, status, estimated_hours, blocked_reason, blocked_note, started_at, submitted_at, first_submitted_at, approved_at, delivered_at, is_overdue, is_demo, version, created_at";

export type TaskFilter = {
  status?: TaskStatus | "open" | "overdue";
  clientId?: string;
  assigneeId?: string;
  q?: string;
  dueFrom?: Date;
  dueTo?: Date;
  limit?: number;
};

const OPEN: TaskStatus[] = ["todo", "in_progress", "in_review", "revisions_required", "blocked"];

export async function listTasks(f: TaskFilter = {}): Promise<TaskRow[]> {
  const supabase = await createClient();
  let q = supabase.from("task_board").select(TASK_COLUMNS).order("due_at", { ascending: true }).limit(f.limit ?? 300);
  if (f.status === "open") q = q.in("status", OPEN);
  else if (f.status === "overdue") q = q.eq("is_overdue", true);
  else if (f.status) q = q.eq("status", f.status);
  if (f.clientId) q = q.eq("client_id", f.clientId);
  if (f.assigneeId) q = q.eq("assignee_id", f.assigneeId);
  if (f.q) q = q.ilike("title", likePattern(f.q));
  if (f.dueFrom) q = q.gte("due_at", f.dueFrom.toISOString());
  if (f.dueTo) q = q.lt("due_at", f.dueTo.toISOString());
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as TaskRow[];
}

export async function getTask(id: string): Promise<TaskRow | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("task_board").select(TASK_COLUMNS).eq("id", id).maybeSingle();
  return (data as unknown as TaskRow) ?? null;
}

export async function listPeople(opts: { activeOnly?: boolean } = {}): Promise<Person[]> {
  const supabase = await createClient();
  let q = supabase.from("profiles").select("id, full_name, role, can_review, status, job_title").order("full_name");
  if (opts.activeOnly) q = q.eq("status", "active");
  const { data } = await q;
  return (data ?? []) as Person[];
}

export async function listClients(): Promise<ClientLite[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("id, name, status, is_demo").is("deleted_at", null).order("name");
  return (data ?? []) as ClientLite[];
}

export async function listCategories(): Promise<{ id: string; name: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("service_categories").select("id, name").eq("is_active", true).order("sort_order");
  return data ?? [];
}

/** Escapes a value for use inside a PostgREST ilike pattern. */
export function likePattern(s: string): string {
  return `%${s.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
}
