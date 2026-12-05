import { BrandMark } from "@/components/ui/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm animate-rise-in">
        <div className="flex flex-col items-center text-center">
          <BrandMark size={72} />
          <p className="mt-6 text-xl font-semibold">نضال الأبيض</p>
          <p className="num mt-1 text-[0.6875rem] uppercase tracking-[0.22em] text-muted" dir="ltr">Nedal Elabid · Operations</p>
        </div>
        <div className="mt-10">{children}</div>
      </div>
    </main>
  );
}
