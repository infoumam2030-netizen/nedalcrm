import "server-only";
import type { CurrentUser } from "./auth";
import { createClient } from "./supabase";

/** Pending items for the Approval Center badge. RLS scopes what each user can count. */
export async function approvalCount(user: CurrentUser): Promise<number> {
  const supabase = await createClient();
  if (user.role === "owner") {
    const { count } = await supabase.from("approval_queue").select("id", { count: "exact", head: true });
    return count ?? 0;
  }
  if (!user.canReview) return 0;
  const { count } = await supabase
    .from("task_submissions").select("id", { count: "exact", head: true })
    .is("decision", null).neq("submitted_by", user.id);
  return count ?? 0;
}

export async function unreadCount(user: CurrentUser): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).is("read_at", null);
  return count ?? 0;
}
