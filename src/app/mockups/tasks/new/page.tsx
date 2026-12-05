import type { Metadata } from "next";
import { AlertTriangle, ChevronDown } from "lucide-react";
import { OwnerShell } from "@/components/shell/owner-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "مهمة جديدة" };

const field = "mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-ink px-4 text-base text-offwhite placeholder:text-dim focus:border-accent focus:outline-none";

export default function NewTaskMock() {
  return (
    <OwnerShell active="المشاريع والمهام">
      <div className="mx-auto max-w-xl animate-rise-in">
        <h1 className="text-2xl font-semibold">مهمة جديدة</h1>
        <p className="mt-1 text-sm text-muted">أربعة حقول فقط مطلوبة. كل شيء آخر اختياري.</p>
        <form className="mt-6 space-y-5">
          <div>
            <label htmlFor="title" className="text-sm">عنوان المهمة <span className="text-accent">*</span></label>
            <input id="title" className={field} placeholder="مثال: تصميم 4 منشورات لعرض نهاية الأسبوع" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="client" className="text-sm">العميل <span className="text-accent">*</span></label>
              <select id="client" className={field} defaultValue="demo"><option value="demo">مطعم المثال (DEMO)</option></select>
            </div>
            <div>
              <label htmlFor="assignee" className="text-sm">المسؤول <span className="text-accent">*</span></label>
              <select id="assignee" className={field} defaultValue="m"><option value="m">عضو فريق تجريبي</option></select>
            </div>
          </div>
          <div role="status" className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-wash p-3 text-sm text-warning">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>إشغال هذا العضو 92% هذا الأسبوع. يمكنك الإسناد على أي حال.</span>
          </div>
          <div>
            <label htmlFor="due" className="text-sm">الموعد النهائي <span className="text-accent">*</span></label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {["اليوم 6 م", "غدًا", "بعد 3 أيام", "الأسبوع القادم"].map((q) => (
                <button type="button" key={q} className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-accent hover:text-accent">{q}</button>
              ))}
            </div>
            <input id="due" type="datetime-local" className={field} />
            <p className="mt-1 text-xs text-dim">بتوقيت الرياض</p>
          </div>
          <details className="group rounded-xl border border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm text-muted">
              خيارات متقدمة
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-4 border-t border-line p-4 text-sm text-muted">
              المشروع · التصنيف · البريف · المراجع · الأولوية · الساعات المقدرة · المرفقات · قائمة التحقق · الاعتماديات
            </div>
          </details>
          <div className="flex gap-2 pt-2">
            <Button variant="accent" type="button" className="flex-1 sm:flex-none">إنشاء وإسناد</Button>
            <Button variant="ghost" type="button">إلغاء</Button>
          </div>
        </form>
      </div>
    </OwnerShell>
  );
}
