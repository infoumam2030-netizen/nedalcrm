import Link from "next/link";
import { Card, SectionTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { formatDateTime } from "@/lib/time/riyadh";
import { requireOwner } from "@/server/auth";
import { listPeople } from "@/server/data";
import { requestNow } from "@/server/now";
import { createClient } from "@/server/supabase";
import { InviteForm, MemberControls, RevokeInvite } from "./team-client";

export default async function TeamPage() {
  await requireOwner();
  const supabase = await createClient();
  const [people, { data: invites }, { data: open }, now] = await Promise.all([
    listPeople(),
    supabase.from("invitations").select("id, email, full_name, can_review, expires_at, accepted_at, revoked_at, created_at").order("created_at", { ascending: false }).limit(30),
    supabase.from("task_board").select("assignee_id, is_overdue").in("status", ["todo", "in_progress", "in_review", "revisions_required", "blocked"]),
    requestNow(),
  ]);
  const load = new Map<string, { open: number; late: number }>();
  for (const t of open ?? []) {
    const e = load.get(t.assignee_id) ?? { open: 0, late: 0 };
    e.open++; if (t.is_overdue) e.late++;
    load.set(t.assignee_id, e);
  }
  const pendingInvites = (invites ?? []).filter((i) => !i.accepted_at && !i.revoked_at && new Date(i.expires_at) > now);
  return (
    <>
      <PageHeader title="الفريق" hint={`${people.filter((p) => p.status === "active").length} عضو نشط`} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <Card>
          <SectionTitle title="الأعضاء" />
          <ul className="divide-y divide-line border-t border-line">
            {people.map((p) => {
              const l = load.get(p.id);
              return (
                <li key={p.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">
                      {p.full_name}
                      {p.role === "owner" && <span className="ms-2 text-xs text-accent">المدير</span>}
                      {p.status === "suspended" && <span className="ms-2 text-xs text-danger">موقوف</span>}
                    </p>
                    <p className="text-xs text-muted">
                      {p.job_title ?? "—"} · <Link href={`/tasks?assignee=${p.id}`} className="hover:text-accent">{l?.open ?? 0} مهمة مفتوحة</Link>
                      {l?.late ? <span className="text-danger"> · {l.late} متأخرة</span> : null}
                    </p>
                  </div>
                  {p.role === "member" && <MemberControls id={p.id} canReview={p.can_review} status={p.status} />}
                </li>
              );
            })}
          </ul>
        </Card>
        <div className="space-y-6">
          <Card>
            <SectionTitle title="دعوة عضو جديد" hint="لا يوجد تسجيل مفتوح: الانضمام بدعوة فقط." />
            <div className="px-5 pb-5"><InviteForm /></div>
          </Card>
          {pendingInvites.length > 0 && (
            <Card>
              <SectionTitle title="دعوات مفتوحة" />
              <ul className="divide-y divide-line border-t border-line text-sm">
                {pendingInvites.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate">{i.full_name}</p>
                      <p className="truncate text-xs text-muted" dir="ltr">{i.email}</p>
                      <p className="text-xs text-dim">تنتهي {formatDateTime(new Date(i.expires_at))}</p>
                    </div>
                    <RevokeInvite id={i.id} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
