import { BrandMark } from "@/components/ui/brand";

// Phase 00 placeholder. Phase 01 replaces this with an auth-aware redirect
// (owner -> /overview, member -> /my-day, anonymous -> /login).
export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <BrandMark size={72} />
      <div>
        <h1 className="text-xl font-semibold">نظام إدارة الأعمال</h1>
        <p className="mt-2 text-sm text-muted">قيد التطوير — المرحلة 00 (التصميم والمعمارية)</p>
      </div>
    </main>
  );
}
