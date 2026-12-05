import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader } from "@/components/ui/page";
import { formatDateTime } from "@/lib/time/riyadh";
import { requireUser } from "@/server/auth";
import { createClient } from "@/server/supabase";
import { redirect } from "next/navigation";
import { DueDecision } from "./due-decision";

type QueueRow = { kind: string; id: string; task_id: string | null; requested_by: string | null; requested_at: string; details: Record<string, unknown> };

export default async function ApprovalsPage() {
  const user = await requireUser();
  if (user.role !== "owner" && !user.canReview) redirect("/my-day");
  const supabase = await createClient();

  let rows: QueueRow[];
  if (user.role === "owner") {
    const { data } = await supabase.from("approval_queue").select("kind, id, task_id, requested_by, requested_at, details").order("requested_at");
    rows = (data ?? []) as QueueRow[];
  } else {
    // Reviewer: pending submissions on tasks they review (RLS limits rows), never their own.
    const { data } = await supabase.from("task_submissions").select("id, task_id, submitted_by, submitted_at, round, note")
      .is("decision", null).neq("submitted_by", user.id).order("submitted_at");
    rows = (data ?? []).map((s) => ({ kind: "task_submission", id: s.id, task_id: s.task_id, requested_by: s.submitted_by, requested_at: s.submitted_at, details: { round: s.round, note: s.note } }));
  }

  const taskIds = [...new Set(rows.map((r) => r.task_id).filter(Boolean))] as string[];
  const personIds = [...new Set(rows.map((r) => r.requested_by).filter(Boolean))] as string[];
  const [tasks, people] = await Promise.all([
    taskIds.length ? supabase.from("task_board").select("id, title, client_name, number").in("id", taskIds) : Promise.resolve({ data: [] }),
    personIds.length ? supabase.from("profiles").select("id, full_name").in("id", personIds) : Promise.resolve({ data: [] }),
  ]);
  const taskBy = new Map((tasks.data ?? []).map((t) => [t.id as string, t]));
  const nameBy = new Map((people.data ?? []).map((p) => [p.id as string, p.full_name as string]));

  const submissions = rows.filter((r) => r.kind === "task_submission");
  const dueRequests = rows.filter((r) => r.kind === "due_date_request");
  const other = rows.filter((r) => r.kind !== "task_submission" && r.kind !== "due_date_request");

  return (
    <>
      <PageHeader title={user.role === "owner" ? "مركز الموافقات" : "المراجعات"} hint={`${rows.length} عنصر بانتظار قرار`} />
      {rows.length === 0 && <Empty title="لا يوجد شيء بانتظارك" hint="كل التسليمات والطلبات تمت معالجتها." />}

      {submissions.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-base font-semibold">تسليمات بانتظار المراجعة <span className="num text-muted">({submissions.length})</span></h2>
          <ul className="space-y-2">
            {submissions.map((r) => {
              const t = taskBy.get(r.task_id!);
              return (
                <li key={r.id}>
                  <Link href={`/tasks/${r.task_id}`} className="block rounded-2xl border border-line bg-ink p-4 hover:border-accent">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{t?.title ?? "مهمة"}</span>
                      <span className="rounded-full bg-accent-wash px-2.5 py-0.5 text-xs text-accent">الجولة {String(r.details.round ?? 1)}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted">{t?.client_name} · {nameBy.get(r.requested_by ?? "") ?? "—"} · {formatDateTime(new Date(r.requested_at))}</p>
                    {typeof r.details.note === "string" && r.details.note && <p className="mt-2 line-clamp-2 text-sm text-muted">{r.details.note}</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {dueRequests.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-base font-semibold">طلبات تمديد المواعيد <span className="num text-muted">({dueRequests.length})</span></h2>
          <ul className="space-y-2">
            {dueRequests.map((r) => {
              const t = taskBy.get(r.task_id!);
              return (
                <li key={r.id}>
                  <Card className="p-4">
                    <Link href={`/tasks/${r.task_id}`} className="font-medium hover:text-accent">{t?.title ?? "مهمة"}</Link>
                    <p className="mt-1 text-xs text-muted">{nameBy.get(r.requested_by ?? "") ?? "—"} · {t?.client_name}</p>
                    <p className="mt-2 text-sm">
                      من <span className="num">{formatDateTime(new Date(String(r.details.current_due_at)))}</span> إلى{" "}
                      <span className="num text-accent">{formatDateTime(new Date(String(r.details.requested_due_at)))}</span>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{String(r.details.reason ?? "")}</p>
                    <DueDecision requestId={r.id} />
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {other.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-semibold">طلبات أخرى</h2>
          <ul className="space-y-2">
            {other.map((r) => (
              <li key={r.id}><Card className="p-4 text-sm">{r.kind} · {formatDateTime(new Date(r.requested_at))}</Card></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
