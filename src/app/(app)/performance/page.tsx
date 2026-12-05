import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { computeScore, type Score } from "@/lib/domain/performance";
import { formatDate, riyadhDateKey } from "@/lib/time/riyadh";
import { requireUser } from "@/server/auth";
import { listPeople, listTasks } from "@/server/data";
import { requestNow } from "@/server/now";
import { createClient } from "@/server/supabase";

const pct = (v: number | null) => (v === null ? "—" : `${v}%`);

function ScoreCard({ name, s }: { name: string; s: Score }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{name}</p>
        <p className="num text-3xl font-semibold text-accent">{s.total ?? "—"}</p>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-xs text-muted">الإنجاز</dt><dd className="num">{pct(s.completion)} <span className="text-xs text-dim">({s.counts.done}/{s.counts.due})</span></dd></div>
        <div><dt className="text-xs text-muted">الالتزام بالمواعيد</dt><dd className="num">{pct(s.punctuality)} <span className="text-xs text-dim">({s.counts.onTime}/{s.counts.submitted})</span></dd></div>
        <div><dt className="text-xs text-muted">الجودة</dt><dd className="num">{pct(s.quality)} <span className="text-xs text-dim">({s.counts.rated} تقييم)</span></dd></div>
        <div><dt className="text-xs text-muted">التواصل</dt><dd className="text-dim">يُقاس لاحقًا</dd></div>
      </dl>
    </Card>
  );
}

export default async function PerformancePage({ searchParams }: PageProps<"/performance">) {
  const user = await requireUser();
  const now = await requestNow();
  const sp = await searchParams;
  const m = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : riyadhDateKey(now).slice(0, 7);
  const [y, mo] = m.split("-").map(Number);
  const next = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7);
  const prev = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
  const from = new Date(`${m}-01T00:00:00+03:00`), to = new Date(`${next}-01T00:00:00+03:00`);

  const supabase = await createClient();
  const isOwner = user.role === "owner";
  const [tasks, { data: rules }, people] = await Promise.all([
    listTasks({ dueFrom: from, dueTo: to, assigneeId: isOwner ? undefined : user.id, limit: 2000 }),
    supabase.from("scoring_rules").select("w_completion, w_punctuality, w_quality, w_communication").order("version", { ascending: false }).limit(1),
    isOwner ? listPeople() : Promise.resolve([]),
  ]);
  const ids = tasks.map((t) => t.id);
  const { data: subs } = ids.length
    ? await supabase.from("task_submissions").select("task_id, quality_rating").in("task_id", ids).not("quality_rating", "is", null)
    : { data: [] as { task_id: string; quality_rating: number }[] };
  const w = rules?.[0] ? {
    w_completion: Number(rules[0].w_completion), w_punctuality: Number(rules[0].w_punctuality),
    w_quality: Number(rules[0].w_quality), w_communication: Number(rules[0].w_communication),
  } : { w_completion: 35, w_punctuality: 30, w_quality: 25, w_communication: 10 };

  const owners = new Map(tasks.map((t) => [t.id, t.assignee_id]));
  const scoreFor = (pid: string) => computeScore(
    tasks.filter((t) => t.assignee_id === pid),
    (subs ?? []).filter((s) => owners.get(s.task_id) === pid).map((s) => Number(s.quality_rating)),
    w,
  );
  const list = isOwner ? people.filter((p) => p.role === "member") : [{ id: user.id, full_name: user.fullName }];

  return (
    <>
      <PageHeader
        title={isOwner ? "أداء الفريق" : "أدائي"}
        hint={`${formatDate(new Date(Date.UTC(y, mo - 1, 15)), { month: "long", year: "numeric" })} · مؤشر استرشادي حسب المهام المستحقة في الشهر`}
        actions={<div className="flex gap-2 text-sm"><Link href={`/performance?month=${prev}`} className="rounded-full border border-line px-4 py-2 hover:border-accent">السابق</Link><Link href={`/performance?month=${next}`} className="rounded-full border border-line px-4 py-2 hover:border-accent">التالي</Link></div>}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => <ScoreCard key={p.id} name={p.full_name} s={scoreFor(p.id)} />)}
      </div>
      <p className="mt-6 text-xs text-dim">
        الأوزان الحالية: الإنجاز {w.w_completion}% · المواعيد {w.w_punctuality}% · الجودة {w.w_quality}% · التواصل {w.w_communication}%.
        التواصل لا يُقاس آليًا في المرحلة 01، لذلك يُعاد توزيع وزنه على المكونات المتاحة. التمديد المعتمد يغيّر الموعد فلا يُحتسب تأخيرًا.
      </p>
    </>
  );
}
