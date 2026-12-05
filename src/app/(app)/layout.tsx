import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MfaSetup } from "@/app/(app)/account/account-client";
import { AppShell } from "@/components/shell/app-shell";
import { BrandLockup, BrandMark } from "@/components/ui/brand";
import { getCurrentUser } from "@/server/auth";
import { approvalCount, unreadCount } from "@/server/queries";
import { createClient } from "@/server/supabase";

async function Frame({ children }: { children: React.ReactNode }) {
  // A session that still owes its second factor gets no rows from the database
  // (see migration 20261206000200), so send it to the MFA step first.
  const supabase = await createClient();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect("/mfa");

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // The owner must enrol MFA before using the system.
  if (user.role === "owner" && aal?.nextLevel !== "aal2") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10">
        <BrandLockup />
        <div className="rounded-2xl border border-line bg-ink p-6">
          <h1 className="text-xl font-semibold">فعّل التحقق بخطوتين</h1>
          <p className="mt-2 text-sm text-muted">حساب المدير يصل إلى كل بيانات النظام، لذلك يجب حمايته برمز من تطبيق مصادقة قبل المتابعة.</p>
          <div className="mt-5"><MfaSetup enabled={false} required={false} /></div>
        </div>
        <form action="/logout" method="post" className="text-center"><button className="text-sm text-muted hover:text-offwhite">تسجيل الخروج</button></form>
      </main>
    );
  }

  const [approvals, unread] = await Promise.all([approvalCount(user), unreadCount(user)]);
  return (
    <AppShell user={{ fullName: user.fullName, role: user.role, canReview: user.canReview }} counts={{ approvals, unread }}>
      {children}
    </AppShell>
  );
}

function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <BrandMark size={48} className="animate-pulse" />
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<Loading />}>
      <Frame>{children}</Frame>
    </Suspense>
  );
}
