import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { MockBanner } from "@/components/ui/mock-banner";

// Phase 00 design mockups. Never served in production unless explicitly enabled.
async function Guard({ children }: { children: React.ReactNode }) {
  await connection(); // read the flag at request time, not at build time
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_MOCKUPS !== "1") notFound();
  return (
    <>
      <MockBanner />
      {children}
    </>
  );
}

export default function MockupsLayout({ children }: LayoutProps<"/mockups">) {
  return (
    <Suspense>
      <Guard>{children}</Guard>
    </Suspense>
  );
}
