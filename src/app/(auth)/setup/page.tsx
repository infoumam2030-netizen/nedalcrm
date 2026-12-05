import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ownerExists } from "@/server/invitations";
import { SetupForm } from "./setup-form";

async function Setup() {
  await connection();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return <p className="text-center text-sm text-warning">أضف SUPABASE_SERVICE_ROLE_KEY و SETUP_TOKEN في متغيرات البيئة أولًا.</p>;
  }
  if (await ownerExists()) notFound();
  return <SetupForm />;
}

export default function SetupPage() {
  return (
    <Suspense>
      <Setup />
    </Suspense>
  );
}
