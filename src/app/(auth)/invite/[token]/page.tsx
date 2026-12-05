import { Suspense } from "react";
import { findOpenInvitation } from "@/server/invitations";
import { AcceptForm } from "./accept-form";

async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invite = await findOpenInvitation(token);
  if (!invite) {
    return (
      <div className="space-y-3 text-center">
        <h1 className="text-lg font-semibold">رابط الدعوة غير صالح</h1>
        <p className="text-sm text-muted">قد يكون الرابط منتهيًا أو مستخدمًا من قبل. اطلب من المالك دعوة جديدة.</p>
      </div>
    );
  }
  return <AcceptForm token={token} email={invite.email} fullName={invite.full_name} />;
}

export default function InvitePage(props: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<p className="text-center text-sm text-muted">جارٍ التحقق من الدعوة…</p>}>
      <Invite params={props.params} />
    </Suspense>
  );
}
