export function BrandLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="tikOverlayMark" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="url(#tikOverlayMark)" />
        <rect x="6.5" y="7.5" width="12" height="10" rx="2.5" stroke="white" strokeWidth="1.9" />
        <rect x="13.5" y="14.5" width="12" height="10" rx="2.5" fill="rgba(255,255,255,0.22)" stroke="white" strokeWidth="1.9" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
        TikOverlay
      </span>
    </span>
  );
}
