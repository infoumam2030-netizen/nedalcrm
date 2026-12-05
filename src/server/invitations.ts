import "server-only";
import { createAdminClient } from "./supabase";
import { tokenHashHex } from "./tokens";

export type OpenInvite = { id: string; email: string; full_name: string; role: "owner" | "member"; can_review: boolean };

export async function findOpenInvitation(token: string): Promise<OpenInvite | null> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("invitations")
    .select("id, email, full_name, role, can_review")
    .eq("token_hash", tokenHashHex(token))
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  return (data as OpenInvite | null) ?? null;
}

export async function ownerExists(): Promise<boolean> {
  const admin = createAdminClient();
  const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "owner");
  return (count ?? 0) > 0;
}

