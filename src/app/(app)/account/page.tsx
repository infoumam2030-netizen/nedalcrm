import { Card, SectionTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { requireUser } from "@/server/auth";
import { createClient } from "@/server/supabase";
import { MfaSetup, PasswordForm, ProfileForm } from "./account-client";

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await requireUser();
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: profile }, { data: factors }] = await Promise.all([
    supabase.from("profiles").select("full_name, job_title, specialty").eq("id", user.id).single(),
    supabase.auth.mfa.listFactors(),
  ]);
  const mfaOn = (factors?.totp ?? []).some((f) => f.status === "verified");
  return (
    <>
      <PageHeader title="حسابي" hint={<span dir="ltr">{user.email}</span>} actions={
        <form action="/logout" method="post"><button className="min-h-11 rounded-full border border-line-strong px-5 text-sm hover:border-danger hover:text-danger">تسجيل الخروج</button></form>
      } />
      {sp.welcome === "1" && <p role="status" className="mb-6 rounded-xl bg-success-wash px-4 py-3 text-sm text-success">أهلًا بك! ابدأ بتفعيل التحقق بخطوتين لحماية الحساب.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="التحقق بخطوتين" />
          <div className="px-5 pb-5"><MfaSetup enabled={mfaOn} required={user.role === "owner"} /></div>
        </Card>
        <Card>
          <SectionTitle title="الملف الشخصي" />
          <div className="px-5 pb-5"><ProfileForm initial={{ full_name: profile?.full_name ?? user.fullName, job_title: profile?.job_title ?? "", specialty: profile?.specialty ?? "" }} /></div>
        </Card>
        <Card>
          <SectionTitle title="كلمة المرور" />
          <div className="px-5 pb-5"><PasswordForm /></div>
        </Card>
      </div>
    </>
  );
}
