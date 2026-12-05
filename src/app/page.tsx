import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BrandMark } from "@/components/ui/brand";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentUser, homeFor } from "@/server/auth";
import { createClient } from "@/server/supabase";

async function Route() {
  await connection(); // always decide per request, never bake a redirect at build time
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect("/mfa");
  }
  const user = await getCurrentUser();
  redirect(user ? homeFor(user) : "/login");
  return null;
}

export default function Home() {
  return (
    <Suspense fallback={<main className="flex min-h-dvh items-center justify-center"><BrandMark size={48} /></main>}>
      <Route />
    </Suspense>
  );
}
