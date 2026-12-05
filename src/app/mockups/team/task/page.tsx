import { connection } from "next/server";
import type { Metadata } from "next";
import { CalendarClock, FileText, LifeBuoy, Link2, MessageSquare, Paperclip, Send } from "lucide-react";
import { TeamShell } from "@/components/shell/team-shell";
import { Button } from "@/components/ui/button";
import { DemoTag, PriorityLabel, StatusBadge } from "@/components/ui/badges";
import { formatDate, formatTime } from "@/lib/time/riyadh";

export const metadata: Metadata = { title: "تفاصيل المهمة" };

export default async function TaskDetailMock() {
  await connection(); // render per request: deadlines are relative to now
  const now = new Date();
  const due = new Date(now.getTime() + 5 * 3600_000);
  return (
    <TeamShell active="مهامي">
      <article className="mx-auto max-w-2xl animate-rise-in">
        <a href="/mockups/team/my-day" className="text-sm text-muted hover:text-offwhite">→ يومي</a>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted">
          <span className="num">T-1002</span>·<span>مطعم المثال</span>·<span>تصوير</span><DemoTag />
        </div>
        <h1 className="mt-2 text-2xl font-semibold">تصوير الأكل</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusBadge status="in_progress" />
          <PriorityLabel priority="high" />
          <span className="text-sm text-muted">التسليم {formatDate(due, { weekday: "long" })} {formatTime(due)} · خلال 5 س</span>
        </div>

        {/* Primary action is always one thumb-reach away */}
        <div className="sticky top-0 z-20 -mx-4 mt-5 border-b border-line bg-void/95 px-4 py-3 backdrop-blur-sm sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button variant="accent" className="col-span-2 sm:col-span-1"><Send className="size-4" />إرسال للمراجعة</Button>
            <Button><Paperclip className="size-4" />ملف أو رابط</Button>
            <Button><MessageSquare className="size-4" />تعليق</Button>
          </div>
        </div>

        <section className="mt-7">
          <h2 className="label">البريف</h2>
          <div className="mt-3 rounded-2xl border border-line bg-ink p-4 text-[0.9375rem] leading-relaxed">
            تصوير 10 أطباق رئيسية بإضاءة طبيعية. زاوية 45° وأعلى. خلفية خشبية داكنة. تسليم ملفات JPG معدلة + RAW في المجلد المشترك.
          </div>
        </section>

        <section className="mt-6">
          <h2 className="label">المراجع والمرفقات</h2>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-ink">
            <li className="flex items-center gap-3 p-4 text-sm"><FileText className="size-4 text-muted" />قائمة الأطباق.pdf<span className="num ms-auto text-xs text-dim" dir="ltr">240 KB</span></li>
            <li className="flex items-center gap-3 p-4 text-sm"><Link2 className="size-4 text-muted" /><span dir="ltr">moodboard (Drive)</span></li>
          </ul>
        </section>

        <section className="mt-6">
          <h2 className="label">قائمة التحقق</h2>
          <ul className="mt-3 space-y-2">
            {[["حجز موعد مع المطعم", true], ["التصوير", false], ["التعديل والتسليم", false]].map(([l, d]) => (
              <li key={String(l)}>
                <label className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-ink px-4 text-sm">
                  <input type="checkbox" defaultChecked={Boolean(d)} className="size-5 accent-[#bef532]" />
                  <span className={d ? "text-muted line-through" : ""}>{String(l)}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h2 className="label">النشاط</h2>
          <ol className="mt-3 space-y-4 border-s border-line ps-5 text-sm">
            <li><span className="text-muted">نضال الأبيض</span> أنشأ المهمة وأسندها إليك</li>
            <li><span className="text-muted">أنت</span> بدأت التنفيذ</li>
            <li className="rounded-xl bg-graphite p-3"><span className="text-muted">أنت:</span> هل يوجد شعار بخلفية شفافة للمطعم؟</li>
          </ol>
        </section>

        <div className="mt-8 grid grid-cols-2 gap-2">
          <Button variant="ghost"><LifeBuoy className="size-4" />طلب مساعدة</Button>
          <Button variant="ghost"><CalendarClock className="size-4" />طلب تمديد</Button>
        </div>
        <p className="mt-2 text-center text-xs text-dim">لا يمكنك تغيير الموعد بنفسك — الطلب يذهب للمالك.</p>
      </article>
    </TeamShell>
  );
}
