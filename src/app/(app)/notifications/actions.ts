"use server";

import type { ActionState } from "@/lib/action-state";
import { uuid } from "@/lib/validation/common";
import { done } from "@/server/act";
import { requireUser } from "@/server/auth";
import { createClient } from "@/server/supabase";

export async function markAllRead(): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_all_notifications_read");
  return done(error, "تم تعليم الكل كمقروء.");
}

export async function markRead(id: string): Promise<void> {
  const user = await requireUser();
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", uuid.parse(id)).eq("user_id", user.id).is("read_at", null);
}
