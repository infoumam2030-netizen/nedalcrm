# DEPLOYMENT.md — Nedal Elabid OS

**Nothing has been deployed by Claude.** No DNS was changed. Publishing to a
domain (e.g. `os.nedalmarketing.com`) requires explicit owner approval. The
personal website and its database are **separate** and must not be touched.

---

## دليل التشغيل خطوة بخطوة (Supabase + Vercel) — بالعربي

> هذا الدليل لتشغيل المرحلة 01 أول مرة. يستغرق تقريبًا 20 دقيقة.
> لا تضع أي مفتاح سري في GitHub أو في المحادثة. المفاتيح تُكتب فقط في إعدادات Vercel.

### الخطوة 1 — قاعدة البيانات (Supabase)
1. افتح مشروع Supabase الخاص بالنظام (**ليس** مشروع الموقع الشخصي).
2. **Database ← Extensions**: ابحث عن `pg_cron` وفعّله.
   ثم من القائمة: **SQL Editor** ← New query. افتح الملف `supabase/setup_all.sql` من GitHub
   (زر **Raw** ثم انسخ الكل)، والصقه، واضغط **Run** مرة واحدة فقط.
   هذا الملف يجمع كل ملفات `supabase/migrations/` بالترتيب ويضيف جدولة التنبيهات.

   (بديل للمطوّرين: `supabase link` ثم `supabase db push`، ثم أمر الجدولة في الخطوة 3.)
3. (مُضمَّن في `setup_all.sql` — فقط للمعلومية) أمر جدولة التنبيهات:
   ```sql
   select cron.schedule('task-alerts', '*/15 * * * *', $$select public.run_task_alerts()$$);
   ```
4. **Authentication ← Sign In / Providers**:
   - أطفئ **Allow new users to sign up** (النظام بالدعوات فقط).
   - Email: اترك تأكيد البريد كما هو (الدعوات تُنشئ حسابات مؤكدة).
   - Password: الحد الأدنى 10 أحرف، وفعّل Leaked password protection إن كانت متاحة.
5. **Authentication ← Multi-Factor**: تأكد أن **TOTP** مفعّل.
6. **Authentication ← URL Configuration** (بعد الخطوة 2 حين تعرف رابط Vercel):
   - Site URL: `https://<اسم-المشروع>.vercel.app`
   - Redirect URLs: أضف `https://<اسم-المشروع>.vercel.app/auth/confirm`
7. **Authentication ← Email Templates ← Reset Password**: استبدل الرابط في القالب بهذا:
   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">إعادة تعيين كلمة المرور</a>
   ```
8. **Project Settings ← API Keys**: ستحتاج ثلاث قيم:
   - Project URL
   - المفتاح العام: `anon` أو `publishable`
   - المفتاح السري: `service_role` أو `secret` (لا يُشارك أبدًا)

### الخطوة 2 — الاستضافة (Vercel)
1. Vercel ← **Add New… ← Project** ← اختر مستودع GitHub `nedalcrm` ← Framework: Next.js (يُكتشف تلقائيًا).
2. قبل الضغط على Deploy افتح **Environment Variables** وأضف:

   | الاسم | القيمة |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL من Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | المفتاح العام (anon / publishable) |
   | `SUPABASE_SERVICE_ROLE_KEY` | المفتاح السري (service_role / secret) — علّم عليه Sensitive |
   | `SETUP_TOKEN` | كلمة عشوائية طويلة (32 حرفًا أو أكثر) تخترعها أنت وتحتفظ بها |
   | `APP_URL` | `https://<اسم-المشروع>.vercel.app` |
   | `INVITE_TTL_HOURS` | `72` (اختياري) |

3. Deploy. بعد انتهاء النشر ارجع إلى Supabase وأكمل الخطوة 1.6 (روابط الموقع).
4. **مهم:** أي تعديل على متغيرات البيئة يحتاج **Redeploy** حتى يعمل.

### الخطوة 3 — إنشاء حساب المالك (مرة واحدة)
1. افتح `https://<اسم-المشروع>.vercel.app/setup`
2. أدخل `SETUP_TOKEN` واسمك وبريدك وكلمة مرور قوية.
3. سيطلب النظام فورًا **تفعيل التحقق بخطوتين**: امسح رمز QR بتطبيق مصادقة (Google Authenticator / 1Password / Authy) وأدخل الرمز.
4. بعد إنشاء المالك تتوقف صفحة `/setup` عن العمل تلقائيًا. يمكنك حذف `SETUP_TOKEN` من Vercel بعدها.

### الخطوة 4 — أول استخدام
1. **الإعدادات ← إنشاء بيانات تجريبية**: عميل «مطعم المثال» + 4 مهام موسومة DEMO (تُحذف بضغطة).
2. **الفريق ← دعوة عضو**: انسخ الرابط وأرسله للموظف (صالح لمرة واحدة).
3. **المهام ← مهمة جديدة**: عنوان + عميل + مسؤول + موعد.

### إذا ظهرت مشكلة
| العرض | السبب المرجّح |
|---|---|
| صفحة «النظام غير مربوط بقاعدة البيانات» | متغيرات `NEXT_PUBLIC_SUPABASE_*` ناقصة أو لم تُعِد النشر بعد إضافتها |
| `/setup` تقول أضف SUPABASE_SERVICE_ROLE_KEY | المفتاح السري أو `SETUP_TOKEN` غير موجود في Vercel |
| رابط استعادة كلمة المرور لا يعمل | قالب البريد (1.7) أو Redirect URLs (1.6) |
| فقدت جهاز التحقق بخطوتين (المالك) | Supabase ← Authentication ← Users ← المستخدم ← احذف عامل MFA، ثم سجّل الدخول وفعّله من جديد |
| الإشعارات «متأخرة / موعد قريب» لا تصل | لم يُفعَّل `pg_cron` أو لم يُنفَّذ أمر الجدولة (1.3) |

---

## Reference (English)

### Targets
| Env | App host | Database | Domain |
|---|---|---|---|
| Development | local `next dev` | local Supabase (`supabase start`) or dev project | localhost |
| Staging / first run | Vercel project (`*.vercel.app`) | Supabase project for the OS | `*.vercel.app` (noindex) |
| Production | Vercel | separate Supabase project, PITR enabled | `os.nedalmarketing.com` — **DNS change needs owner approval** |

### Environment variables
See `.env.example` (names only). Rules:
- `NEXT_PUBLIC_*` values are public by design (URL + anon/publishable key only). They are inlined at build time: **redeploy after changing them**.
- `SUPABASE_SERVICE_ROLE_KEY` only on the server, never in client bundles, never in git. Used only for: accepting invitations (creating the auth user), and the one-time owner setup.
- `SETUP_TOKEN` gates `/setup`, which also refuses to run once any owner exists.

### Supabase checklist (per environment)
1. Apply `supabase/migrations/*` in filename order.
2. Auth: signups disabled; TOTP MFA enabled; Site URL + `/auth/confirm` redirect; recovery template uses `token_hash` (see step 1.7 above); password min length ≥ 10.
3. `pg_cron`: `select cron.schedule('task-alerts', '*/15 * * * *', $$select public.run_task_alerts()$$);`
4. Storage bucket `task-files` is created **private** by migration; files are served only through 10-minute signed URLs from `/files/[attachmentId]`.
5. Owner account via `/setup` (MFA enrolment is mandatory before any page renders; the database itself denies aal1 sessions once MFA is enrolled).
6. Backups: daily (Pro plan) + PITR in production; restore drill before go-live (Phase 05).

### Release procedure
1. PR → CI: `npm run lint && npm run typecheck && npm test && npm run db:test && npm run build` (+ E2E against staging once available).
2. Apply new migrations to staging; smoke test; owner UAT.
3. Owner approval → apply migrations to production → deploy → smoke test.
4. Rollback: app = Vercel "Promote" previous deployment; DB = forward-fix migration (never destructive down-migrations on prod data); PITR as last resort.

### Local run
```bash
npm install
cp .env.example .env.local   # fill in values for a dev Supabase project
npm run dev                  # http://localhost:3000
npm test                     # unit tests
npm run db:test              # needs postgresql-16 server binaries locally
```
Without Supabase variables the app runs and shows the "not configured" page.
