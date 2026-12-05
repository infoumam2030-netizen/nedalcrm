import type { Metadata } from "next";
import { BrandLockup } from "@/components/ui/brand";

export const metadata: Metadata = { title: "نماذج الواجهات" };

const SCREENS = [
  ["/mockups/login", "تسجيل الدخول", "دخول خاص — بدون تسجيل عام"],
  ["/mockups/owner", "نظرة عامة (المالك)", "التحية بتوقيت الرياض + «يحتاج تدخلك الآن»"],
  ["/mockups/approvals", "مركز الموافقات", "تسليمات وطلبات تمديد"],
  ["/mockups/tasks", "المهام", "قائمة + كانبان، التأخير محسوب تلقائيًا"],
  ["/mockups/tasks/new", "مهمة جديدة", "4 حقول مطلوبة + تنبيه الحمل الزائد"],
  ["/mockups/team/my-day", "يومي (الموظف)", "مرتبة تلقائيًا حسب التأخير والأولوية والموعد"],
  ["/mockups/team/task", "تفاصيل المهمة (الموظف)", "كل شيء في مكان واحد + أزرار كبيرة"],
];

export default function MockupsIndex() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <BrandLockup />
      <h1 className="mt-8 text-2xl font-semibold">نماذج الواجهات — Phase 00</h1>
      <p className="mt-2 text-sm text-muted">للمراجعة البصرية فقط. لا توجد قاعدة بيانات أو صلاحيات فعلية في هذه الصفحات.</p>
      <ul className="mt-8 divide-y divide-line rounded-2xl border border-line bg-ink">
        {SCREENS.map(([href, title, hint]) => (
          <li key={href}>
            <a href={href} className="block px-5 py-4 hover:bg-graphite">
              <div className="text-sm font-medium">{title}</div>
              <div className="mt-0.5 text-xs text-muted">{hint}</div>
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
