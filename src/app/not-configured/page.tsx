import { BrandMark } from "@/components/ui/brand";

export default function NotConfigured() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <BrandMark size={72} />
      <div className="max-w-md">
        <h1 className="text-xl font-semibold">النظام غير مربوط بقاعدة البيانات بعد</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          أضف متغيرات البيئة التالية في إعدادات الاستضافة ثم أعد النشر:
        </p>
        <ul className="num mt-4 space-y-1 text-xs text-offwhite" dir="ltr">
          <li>NEXT_PUBLIC_SUPABASE_URL</li>
          <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
          <li>SUPABASE_SERVICE_ROLE_KEY</li>
          <li>SETUP_TOKEN</li>
          <li>APP_URL</li>
        </ul>
      </div>
    </main>
  );
}
