import type { Metadata } from "next";
import { BrandMark } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "تسجيل الدخول" };
const field = "mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-ink px-4 text-base placeholder:text-dim focus:border-accent focus:outline-none";

export default function LoginMock() {
  return (
    <main className="flex min-h-[calc(100dvh-29px)] items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm animate-rise-in">
        <div className="flex flex-col items-center text-center">
          <BrandMark size={72} />
          <h1 className="mt-6 text-2xl font-semibold">نضال الأبيض</h1>
          <p className="num mt-1 text-[0.6875rem] uppercase tracking-[0.22em] text-muted" dir="ltr">Nedal Elabid · Operations</p>
        </div>
        <form className="mt-10 space-y-4">
          <div>
            <label htmlFor="email" className="text-sm">البريد الإلكتروني</label>
            <input id="email" type="email" dir="ltr" autoComplete="email" className={`${field} text-left`} />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="pw" className="text-sm">كلمة المرور</label>
              <a href="#" className="text-xs text-muted hover:text-accent">نسيت كلمة المرور؟</a>
            </div>
            <input id="pw" type="password" autoComplete="current-password" className={field} />
          </div>
          <Button variant="accent" type="button" className="w-full">دخول</Button>
        </form>
        <p className="mt-8 text-center text-xs text-dim">نظام خاص. الحسابات تُنشأ بدعوة من المالك فقط.</p>
      </div>
    </main>
  );
}
