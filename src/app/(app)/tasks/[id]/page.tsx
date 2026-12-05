import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleAlert, Paperclip, Link2 } from "lucide-react";
import { Card, SectionTitle } from "@/components/ui/card";
import { DemoTag, OverdueBadge, PriorityLabel, StatusBadge } from "@/components/ui/badges";
import { activityLabel, BLOCK_REASON_LABEL } from "@/lib/domain/activity";
import { TASK_STATUS_LABEL, type TaskStatus } from "@/lib/domain/task";
import { formatDateTime, relativeDue, toRiyadhInput } from "@/lib/time/riyadh";
import { requireUser } from "@/server/auth";
import { getTask, listPeople } from "@/server/data";
import { requestNow } from "@/server/now";
import { createClient } from "@/server/supabase";
import { AttachmentRemove, ChecklistItem, CommentForm, OwnerTools, WorkflowPanel } from "./workflow";

type Attachment = { id: string; kind: "file" | "link"; purpose: "reference" | "delivery"; url: string | null; title: string | null; size_bytes: number | null; submission_id: string | null; uploaded_by: string; created_at: string };
type Submission = { id: string; round: number; note: string | null; submitted_at: string; decision: "approved" | "revisions_required" | null; feedback: string | null; quality_rating: number | null; decided_at: string | null; submitted_by: string };
type Comment = { id: string; body: string; kind: "comment" | "help_request"; created_at: string; author_id: string; author: { full_name: string } | null };
type Log = { id: number; action: string; created_at: string; after: Record<string, unknown> | null; actor: { full_name: string } | null; actor_type: string };

const UUID = /^[0-9a-f-]{36}$/i;
const size = (b: number | null) => (b == null ? "" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

export default async function TaskPage({ params, searchParams }: PageProps<"/tasks/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser();
  const task = await getTask(id); // RLS: null when the user may not see it
  if (!task) notFound();
  const sp = await searchParams;

  const supabase = await createClient();
  const [att, subs, comments, logs, checklist, dueReq, now, people] = await Promise.all([
    supabase.from("task_attachments").select("id, kind, purpose, url, title, size_bytes, submission_id, uploaded_by, created_at").eq("task_id", id).order("created_at"),
    supabase.from("task_submissions").select("id, round, note, submitted_at, decision, feedback, quality_rating, decided_at, submitted_by").eq("task_id", id).order("round", { ascending: false }),
    supabase.from("task_comments").select("id, body, kind, created_at, author_id, author:profiles!task_comments_author_id_fkey(full_name)").eq("task_id", id).order("created_at"),
    supabase.from("activity_logs").select("id, action, created_at, after, actor_type, actor:profiles!activity_logs_actor_id_fkey(full_name)").eq("task_id", id).order("created_at", { ascending: false }).limit(50),
    supabase.from("task_checklist_items").select("id, body, is_done").eq("task_id", id).order("sort_order"),
    supabase.from("due_date_requests").select("id, requested_due_at, reason, status, decision_note, created_at").eq("task_id", id).order("created_at", { ascending: false }).limit(5),
    requestNow(),
    user.role === "owner" ? listPeople({ activeOnly: true }) : Promise.resolve([]),
  ]);
  const attachments = (att.data ?? []) as Attachment[];
  const submissions = (subs.data ?? []) as Submission[];
  const commentRows = (comments.data ?? []) as unknown as Comment[];
  const logRows = (logs.data ?? []) as unknown as Log[];

  const isOwner = user.role === "owner";
  const isAssignee = task.assignee_id === user.id;
  const pending = submissions.find((s) => s.decision === null);
  const canReview = (isOwner || (task.reviewer_id === user.id && user.canReview)) && !!pending && pending.submitted_by !== user.id;
  const draftDelivery = attachments.filter((a) => a.purpose === "delivery" && !a.submission_id);
  const due = new Date(task.due_at);
  const closed = ["approved", "delivered", "cancelled"].includes(task.status);
  const lastFeedback = submissions.find((s) => s.decision === "revisions_required");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-6">
        {sp.created === "1" && <p role="status" className="rounded-xl bg-success-wash px-4 py-3 text-sm text-success">تم إنشاء المهمة وإشعار المسؤول.</p>}
        <header>
          <p className="text-sm text-muted"><Link href={isOwner ? `/clients/${task.client_id}` : "/tasks"} className="hover:text-accent">{task.client_name}</Link> · <span className="num" dir="ltr">#{task.number}</span></p>
          <h1 className="mt-1 text-2xl font-semibold leading-snug">{task.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={task.status} />
            {task.is_overdue && <OverdueBadge />}
            <PriorityLabel priority={task.priority} />
            {task.is_demo && <DemoTag />}
          </div>
        </header>

        {task.status === "revisions_required" && lastFeedback?.feedback && (
          <div className="rounded-2xl border border-warning/40 bg-warning-wash p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-warning"><CircleAlert className="size-4" aria-hidden /> المطلوب تعديله (الجولة {lastFeedback.round})</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{lastFeedback.feedback}</p>
          </div>
        )}
        {task.status === "blocked" && (
          <div className="rounded-2xl border border-danger/40 bg-danger-wash p-4 text-sm">
            <p className="font-medium text-danger">متوقفة: {BLOCK_REASON_LABEL[task.blocked_reason ?? "other"]}</p>
            {task.blocked_note && <p className="mt-1 whitespace-pre-wrap">{task.blocked_note}</p>}
          </div>
        )}

        <Card>
          <SectionTitle title="الوصف" />
          <div className="px-5 pb-5 text-sm leading-relaxed">
            {task.brief ? <p className="whitespace-pre-wrap">{task.brief}</p> : <p className="text-dim">لا يوجد وصف.</p>}
            {(checklist.data?.length ?? 0) > 0 && (
              <ul className="mt-4 space-y-1">
                {checklist.data!.map((c) => <ChecklistItem key={c.id} id={c.id} body={c.body} done={c.is_done} disabled={!isAssignee && !isOwner} />)}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <SectionTitle title="المرفقات والتسليمات" hint="ملفات التسليم تُرفق مع الإرسال للمراجعة ولا يمكن حذفها بعده." />
          <ul className="divide-y divide-line border-t border-line">
            {attachments.length === 0 && <li className="px-5 py-4 text-sm text-dim">لا توجد مرفقات بعد.</li>}
            {attachments.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                {a.kind === "file" ? <Paperclip className="size-4 shrink-0 text-muted" aria-hidden /> : <Link2 className="size-4 shrink-0 text-muted" aria-hidden />}
                <a href={`/files/${a.id}`} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate hover:text-accent">{a.title || a.url}</a>
                <span className="num text-xs text-dim">{size(a.size_bytes)}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${a.purpose === "delivery" ? "bg-accent-wash text-accent" : "bg-graphite-hard text-muted"}`}>
                  {a.purpose === "delivery" ? (a.submission_id ? "مُسلَّم" : "تسليم (مسودة)") : "مرجع"}
                </span>
                {!a.submission_id && (a.uploaded_by === user.id || isOwner) && <AttachmentRemove id={a.id} />}
              </li>
            ))}
          </ul>
        </Card>

        {submissions.length > 0 && (
          <Card>
            <SectionTitle title="جولات المراجعة" />
            <ol className="space-y-3 px-5 pb-5">
              {submissions.map((s) => (
                <li key={s.id} className="rounded-xl border border-line p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">الجولة {s.round}</span>
                    <span className="text-xs text-muted">{formatDateTime(new Date(s.submitted_at))}</span>
                  </div>
                  {s.note && <p className="mt-2 whitespace-pre-wrap text-muted">{s.note}</p>}
                  <p className="mt-2 text-xs">
                    {s.decision === null ? <span className="text-accent">بانتظار المراجعة</span>
                      : s.decision === "approved" ? <span className="text-success">تم الاعتماد{s.quality_rating ? ` · الجودة ${s.quality_rating}/5` : ""}</span>
                      : <span className="text-warning">مطلوب تعديلات</span>}
                  </p>
                  {s.feedback && <p className="mt-1 whitespace-pre-wrap">{s.feedback}</p>}
                </li>
              ))}
            </ol>
          </Card>
        )}

        <Card>
          <SectionTitle title="التعليقات" />
          <ul className="space-y-3 px-5">
            {commentRows.map((c) => (
              <li key={c.id} className={`rounded-xl p-3 text-sm ${c.kind === "help_request" ? "border border-warning/40" : "bg-graphite"}`}>
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="font-medium text-offwhite">{c.author?.full_name ?? "—"}</span>
                  {c.kind === "help_request" && <span className="text-warning">طلب مساعدة</span>}
                  <span>{formatDateTime(new Date(c.created_at))}</span>
                </p>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">{c.body}</p>
              </li>
            ))}
          </ul>
          <div className="p-5"><CommentForm taskId={id} canAskHelp={isAssignee && !isOwner} /></div>
        </Card>

        <Card>
          <SectionTitle title="سجل النشاط" hint="لا يمكن تعديله أو حذفه." />
          <ol className="space-y-2 px-5 pb-5 text-sm">
            {logRows.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-x-2 border-s border-line ps-3">
                <span className="font-medium">{l.actor?.full_name ?? (l.actor_type === "system" ? "النظام" : "—")}</span>
                <span className="text-muted">
                  {activityLabel(l.action)}
                  {l.action === "task.status_changed" && typeof l.after?.status === "string" && <> ← {TASK_STATUS_LABEL[l.after.status as TaskStatus]}</>}
                </span>
                <span className="text-xs text-dim">{formatDateTime(new Date(l.created_at))}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <Card className="p-5 text-sm">
          <dl className="space-y-3">
            <div className="flex justify-between gap-3"><dt className="text-muted">الموعد</dt><dd className="text-left">{formatDateTime(due)}{!closed && <span className={`block text-xs ${task.is_overdue ? "text-danger" : "text-dim"}`}>{relativeDue(due, now).text}</span>}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">المسؤول</dt><dd>{task.assignee_name}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">المراجِع</dt><dd>{task.reviewer_id ? (people.find((p) => p.id === task.reviewer_id)?.full_name ?? "مراجِع") : "المدير"}</dd></div>
            {task.estimated_hours && <div className="flex justify-between gap-3"><dt className="text-muted">ساعات مقدّرة</dt><dd className="num">{task.estimated_hours}</dd></div>}
          </dl>
        </Card>
        <WorkflowPanel
          taskId={id}
          status={task.status}
          isAssignee={isAssignee}
          isOwner={isOwner}
          canReview={canReview}
          canDeliver={task.status === "approved" && (isOwner || (task.reviewer_id === user.id && user.canReview))}
          draftDeliveries={draftDelivery.length}
          dueInput={toRiyadhInput(due)}
          duePending={(dueReq.data ?? []).some((r) => r.status === "pending")}
        />
        {isOwner && (
          <OwnerTools
            taskId={id}
            status={task.status}
            people={people.map((p) => ({ id: p.id, name: p.full_name, canReview: p.can_review && p.role !== "owner" }))}
            assigneeId={task.assignee_id}
            reviewerId={task.reviewer_id}
            dueInput={toRiyadhInput(due)}
          />
        )}
      </aside>
    </div>
  );
}
