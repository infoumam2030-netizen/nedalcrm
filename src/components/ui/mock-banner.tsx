import { DemoTag } from "./badges";

/** Shown on every Phase 00 mockup so nothing is mistaken for live data. */
export function MockBanner() {
  return (
    <div className="flex items-center justify-center gap-2 border-b border-warning/30 bg-warning-wash px-4 py-1.5 text-center text-xs text-warning">
      <DemoTag />
      نموذج تصميم (Phase 00) — البيانات توضيحية وغير مرتبطة بقاعدة البيانات
    </div>
  );
}
