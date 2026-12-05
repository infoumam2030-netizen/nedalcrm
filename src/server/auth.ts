import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "./supabase";

export type Role = "owner" | "member";
export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  canReview: boolean;
  jobTitle: string | null;
  /** Authenticator assurance level of this session ("aal1" password, "aal2" MFA). */
  aal: string;
};

/**
 * Data Access Layer entry point. Verifies the JWT (getClaims), then loads the
 * profile. Suspended accounts resolve to null. Deduplicated per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const claims = data.claims as { sub: string; email?: string; aal?: string };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role, can_review, status, job_title")
    .eq("id", claims.sub)
    .maybeSingle();
  if (!profile || profile.status !== "active") return null;
  return {
    id: profile.id,
    email: claims.email ?? "",
    fullName: profile.full_name,
    role: profile.role,
    canReview: profile.can_review,
    jobTitle: profile.job_title,
    aal: claims.aal ?? "aal1",
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Owner-only pages. Members are sent to their own workspace. */
export async function requireOwner(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "owner") redirect("/my-day");
  return user;
}

export function homeFor(user: Pick<CurrentUser, "role">): string {
  return user.role === "owner" ? "/overview" : "/my-day";
}
