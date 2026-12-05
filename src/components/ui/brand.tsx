/* eslint-disable @next/next/no-img-element */
// The ORIGINAL monogram from nedalmarketing.com/favicon.ico (not redrawn).
// The site has no separate logo file: its wordmark is live text "نضال الأبيض".
export function BrandMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  const src = size <= 32 ? "/brand/original/favicon-64.png" : size <= 64 ? "/brand/original/favicon-128.png" : "/brand/original/favicon-256.png";
  return (
    <img src={src} width={size} height={size} alt="Nedal Elabid" className={`shrink-0 rounded-[22%] ${className}`} />
  );
}

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <BrandMark size={32} />
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-semibold">نضال الأبيض</div>
          <div className="num text-[0.625rem] uppercase tracking-[0.22em] text-muted" dir="ltr">
            Nedal Elabid
          </div>
        </div>
      )}
    </div>
  );
}
