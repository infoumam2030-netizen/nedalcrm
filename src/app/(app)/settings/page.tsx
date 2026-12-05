import { Card, SectionTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page";
import { formatDateTime } from "@/lib/time/riyadh";
import { requireOwner } from "@/server/auth";
import { createClient } from "@/server/supabase";
import { DemoControls, WeightsForm } from "./settings-client";

const SETTING_LABEL: Record<string, string> = {
  vat_rate: "ضريبة القيمة المضافة", timezone: "المنطقة الزمنية", currency: "العملة", renewal_alert_days: "تنبيهات التجديد (أيام قبل)",
};

export default async function SettingsPage() {
  await requireOwner();
  const supabase = await createClient();
  const [{ data: settings }, { data: rules }, { count: demo }] = await Promise.all([
    supabase.from("application_settings").select("key, value").order("key"),
    supabase.from("scoring_rules").select("version, w_completion, w_punctuality, w_quality, w_communication, effective_from").order("version", { ascending: false }).limit(5),
    supabase.from("clients").select("id", { count: "exact", head: true }).eq("is_demo", true).is("deleted_at", null),
  ]);
  const current = rules?.[0];
  return (
    <>
      <PageHeader title="الإعدادات" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="إعدادات النظام" hint="ثابتة في المرحلة 01. تعديلها يأتي مع الإدارة المالية." />
          <dl className="divide-y divide-line border-t border-line text-sm">
            {(settings ?? []).map((s) => (
              <div key={s.key} className="flex justify-between gap-4 px-5 py-3">
                <dt className="text-muted">{SETTING_LABEL[s.key] ?? s.key}</dt>
                <dd className="num" dir="ltr">{s.key === "vat_rate" ? `${Number(s.value) * 100}%` : Array.isArray(s.value) ? s.value.join(", ") : String(s.value)}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <SectionTitle title="أوزان تقييم الأداء" hint={current ? `النسخة ${current.version} · منذ ${formatDateTime(new Date(current.effective_from))}` : undefined} />
          <div className="px-5 pb-5">
            <WeightsForm current={{
              w_completion: Number(current?.w_completion ?? 35), w_punctuality: Number(current?.w_punctuality ?? 30),
              w_quality: Number(current?.w_quality ?? 25), w_communication: Number(current?.w_communication ?? 10),
            }} />
            <p className="mt-3 text-xs text-dim">كل تعديل يُحفظ كنسخة جديدة ويُسجَّل في سجل النشاط. النسخ السابقة لا تُعدَّل.</p>
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <SectionTitle title="البيانات التجريبية" hint="عميل «مطعم المثال» وأربع مهام، كلها موسومة DEMO ويمكن حذفها بضغطة." />
          <div className="px-5 pb-5"><DemoControls hasDemo={(demo ?? 0) > 0} /></div>
        </Card>
      </div>
    </>
  );
}
