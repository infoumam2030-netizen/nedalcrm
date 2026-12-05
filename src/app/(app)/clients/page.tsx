import Link from "next/link";
import { Plus } from "lucide-react";
import { DemoTag } from "@/components/ui/badges";
import { Card } from "@/components/ui/card";
import { Empty, PageHeader } from "@/components/ui/page";
import { formatDate } from "@/lib/time/riyadh";
import { requireOwner } from "@/server/auth";
import { listPeople } from "@/server/data";
import { createClient } from "@/server/supabase";
import { createClientAction } from "./actions";
import { ClientForm } from "./client-form";
import { CLIENT_STATUS_LABEL } from "@/lib/domain/client";

export default async function ClientsPage() {
  await requireOwner();
  const supabase = await createClient();
  const [{ data: clients }, { data: open }, people] = await Promise.all([
    supabase.from("clients").select("id, name, status, business_category, renewal_date, is_demo, account_manager_id").is("deleted_at", null).order("name"),
    supabase.from("task_board").select("client_id, is_overdue").in("status", ["todo", "in_progress", "in_review", "revisions_required", "blocked"]),
    listPeople({ activeOnly: true }),
  ]);
  const counts = new Map<string, { open: number; late: number }>();
  for (const t of open ?? []) {
    const e = counts.get(t.client_id) ?? { open: 0, late: 0 };
    e.open++; if (t.is_overdue) e.late++;
    counts.set(t.client_id, e);
  }
  return (
    <>
      <PageHeader title="العملاء" hint={`${clients?.length ?? 0} عميل`} />
      <details className="mb-6 rounded-2xl border border-line bg-ink p-5" open={!clients?.length}>
        <summary className="flex cursor-pointer items-center gap-2 font-medium"><Plus className="size-4" aria-hidden /> إضافة عميل</summary>
        <div className="mt-5"><ClientForm action={createClientAction} people={people} submitLabel="إضافة العميل" /></div>
      </details>
      {!clients?.length ? <Empty title="لا يوجد عملاء بعد" hint="أضف أول عميل لتتمكن من إنشاء المهام." /> : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((c) => {
            const n = counts.get(c.id);
            return (
              <Link key={c.id} href={`/clients/${c.id}`}>
                <Card className="h-full p-5 transition-colors hover:border-line-strong">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{c.name}</p>
                    {c.is_demo && <DemoTag />}
                  </div>
                  <p className="mt-1 text-xs text-muted">{c.business_category ?? "—"} · {CLIENT_STATUS_LABEL[c.status]}</p>
                  <div className="mt-4 flex items-center justify-between text-xs text-muted">
                    <span className="num">{n?.open ?? 0} مهمة مفتوحة{n?.late ? <span className="text-danger"> · {n.late} متأخرة</span> : null}</span>
                    {c.renewal_date && <span>تجديد {formatDate(new Date(`${c.renewal_date}T12:00:00+03:00`), { day: "numeric", month: "short", year: "numeric" })}</span>}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
