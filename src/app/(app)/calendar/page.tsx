import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/ui/page";
import { formatDate, riyadhDateKey } from "@/lib/time/riyadh";
import { requireUser } from "@/server/auth";
import { listTasks } from "@/server/data";
import { requestNow } from "@/server/now";

const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const user = await requireUser();
  const now = await requestNow();
  const sp = await searchParams;
  const m = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : riyadhDateKey(now).slice(0, 7);
  const [y, mo] = m.split("-").map(Number);
  const first = new Date(Date.UTC(y, mo - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const lead = first.getUTCDay(); // Sunday-first week, as in Saudi calendars
  const prev = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7);

  const tasks = (await listTasks({
    assigneeId: user.role === "owner" ? undefined : user.id, limit: 1000,
    dueFrom: new Date(`${m}-01T00:00:00+03:00`), dueTo: new Date(`${next}-01T00:00:00+03:00`),
  })).filter((t) => t.status !== "cancelled");
  const byDay = new Map<string, typeof tasks>();
  for (const t of tasks) {
    const k = riyadhDateKey(new Date(t.due_at));
    byDay.set(k, [...(byDay.get(k) ?? []), t]);
  }
  const today = riyadhDateKey(now);
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <>
      <PageHeader
        title="التقويم"
        hint={formatDate(new Date(Date.UTC(y, mo - 1, 15)), { month: "long", year: "numeric" })}
        actions={
          <div className="flex gap-1">
            <Link href={`/calendar?month=${prev}`} className="flex size-11 items-center justify-center rounded-full border border-line hover:border-accent" aria-label="الشهر السابق"><ChevronRight className="size-4" /></Link>
            <Link href="/calendar" className="flex min-h-11 items-center rounded-full border border-line px-4 text-sm hover:border-accent">اليوم</Link>
            <Link href={`/calendar?month=${next}`} className="flex size-11 items-center justify-center rounded-full border border-line hover:border-accent" aria-label="الشهر التالي"><ChevronLeft className="size-4" /></Link>
          </div>
        }
      />
      {/* Desktop: month grid */}
      <div className="hidden overflow-hidden rounded-2xl border border-line md:block">
        <div className="grid grid-cols-7 border-b border-line bg-ink text-center text-xs text-muted">
          {WEEKDAYS.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const key = d ? `${m}-${String(d).padStart(2, "0")}` : `x${i}`;
            const list = d ? byDay.get(key) ?? [] : [];
            return (
              <div key={key} className={`min-h-28 border-b border-s border-line p-1.5 ${d ? "bg-ink" : "bg-void"}`}>
                {d && <p className={`num mb-1 text-xs ${key === today ? "inline-flex size-6 items-center justify-center rounded-full bg-accent font-semibold text-accent-ink" : "text-dim"}`}>{d}</p>}
                <ul className="space-y-1">
                  {list.slice(0, 3).map((t) => (
                    <li key={t.id}>
                      <Link href={`/tasks/${t.id}`} className={`block truncate rounded-md px-1.5 py-1 text-[0.7rem] ${t.is_overdue ? "bg-danger-wash text-danger" : ["approved", "delivered"].includes(t.status) ? "bg-success-wash text-success" : "bg-graphite-hard"}`} title={t.title}>{t.title}</Link>
                    </li>
                  ))}
                  {list.length > 3 && <li className="px-1.5 text-[0.7rem] text-muted">+{list.length - 3}</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
      {/* Mobile: agenda */}
      <ul className="space-y-4 md:hidden">
        {[...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, list]) => (
          <li key={day}>
            <p className={`mb-2 text-sm ${day === today ? "text-accent" : "text-muted"}`}>{formatDate(new Date(`${day}T12:00:00+03:00`), { weekday: "long", day: "numeric", month: "long" })}</p>
            <ul className="space-y-2">
              {list.map((t) => (
                <li key={t.id}><Link href={`/tasks/${t.id}`} className={`block rounded-xl border p-3 text-sm ${t.is_overdue ? "border-danger/40" : "border-line"} bg-ink`}>{t.title}<span className="block text-xs text-muted">{t.client_name}</span></Link></li>
              ))}
            </ul>
          </li>
        ))}
        {byDay.size === 0 && <li className="text-sm text-muted">لا توجد مواعيد في هذا الشهر.</li>}
      </ul>
    </>
  );
}
