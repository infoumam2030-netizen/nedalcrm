import type { Metadata } from "next";
import { CalendarClock, CheckCheck, ExternalLink } from "lucide-react";
import { OwnerShell } from "@/components/shell/owner-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DemoTag } from "@/components/ui/badges";

export const metadata: Metadata = { title: "مركز الموافقات" };

const TABS = ["الكل", "تسليمات", "تمديد مواعيد", "إسناد مقترح", "طلبات إضافية", "عروض أسعار"];

export default function ApprovalsMock() {
  return (
    <OwnerShell active="مركز الموافقات">
      <div className="mx-auto max-w-4xl animate-rise-in">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">مركز الموافقات</h1>
          <DemoTag />
        </div>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist">
          {TABS.map((t, i) => (
            <button key={t} role="tab" aria-selected={i === 0}
              className={`shrink-0 rounded-full px-4 py-2 text-sm ${i === 0 ? "bg-offwhite text-void" : "border border-line text-muted hover:text-offwhite"} ${i > 2 ? "opacity-40" : ""}`}
              disabled={i > 2} title={i > 2 ? "مرحلة لاحقة" : undefined}>
              {t}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          <Card className="p-5">
            <div className="flex items-start gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-wash text-accent"><CheckCheck className="size-[18px]" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="label">تسليم مهمة</span>·<span className="num">T-1004</span>·<span>الجولة 1</span>·<span>منذ 40 د</span>
                </div>
                <h2 className="mt-1 text-base font-semibold">تصميم منشورات الشهر</h2>
                <p className="mt-1 text-sm text-muted">مطعم المثال · أرسلها عضو فريق تجريبي</p>
                <blockquote className="mt-3 rounded-xl bg-graphite p-3 text-sm text-offwhite/90">«12 تصميم حسب الخطة، الملفات المفتوحة في المجلد»</blockquote>
                <a href="#" className="mt-3 inline-flex items-center gap-1.5 text-sm text-accent"><ExternalLink className="size-4" />رابط التسليم</a>
                <div className="mt-4">
                  <label className="label" htmlFor="q">تقييم الجودة (اختياري)</label>
                  <div id="q" className="mt-2 flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} className="num size-9 rounded-full border border-line text-sm text-muted hover:border-accent hover:text-accent">{n}</button>
                    ))}
                  </div>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button variant="accent">اعتماد</Button>
                  <Button>طلب تعديل</Button>
                  <Button variant="ghost">رفض</Button>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-start gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-warning-wash text-warning"><CalendarClock className="size-[18px]" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="label">طلب تمديد موعد</span>·<span className="num">T-1002</span>·<span>منذ ساعتين</span>
                </div>
                <h2 className="mt-1 text-base font-semibold">تصوير الأكل</h2>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-graphite p-3"><dt className="text-xs text-muted">الموعد الحالي</dt><dd className="mt-1">اليوم 5:00 م</dd></div>
                  <div className="rounded-xl bg-graphite p-3"><dt className="text-xs text-muted">الموعد المطلوب</dt><dd className="mt-1 text-warning">بعد غد 5:00 م</dd></div>
                </dl>
                <p className="mt-3 text-sm text-muted">السبب: المطعم أجّل تجهيز الأطباق للتصوير.</p>
                <label className="mt-4 flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-[#bef532]" defaultChecked />
                  التأخير لا يتحمله الموظف (يُستبعد من تقييم الالتزام)
                </label>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Button variant="accent">موافقة</Button>
                  <Button variant="ghost">رفض</Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </OwnerShell>
  );
}
