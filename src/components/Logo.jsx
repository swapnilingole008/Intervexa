export function LogoMark({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0 sm:w-12 sm:h-12">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a855f7" />
          <stop offset="0.5" stopColor="#6366f1" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
        <filter id="lglow"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <path d="M32 3l7.5 21.5L61 32l-21.5 7.5L32 61l-7.5-21.5L3 32l21.5-7.5z" fill="url(#lg1)" filter="url(#lglow)" opacity=".6" />
      <path d="M32 3l7.5 21.5L61 32l-21.5 7.5L32 61l-7.5-21.5L3 32l21.5-7.5z" fill="url(#lg1)" />
      <path d="M32 18l3.4 10.6L46 32l-10.6 3.4L32 46l-3.4-10.6L18 32l10.6-3.4z" fill="#0a1450" opacity=".4" />
    </svg>
  )
}

export default function Logo() {
  return (
    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
      <LogoMark />
      <div className="leading-tight">
        <div className="whitespace-nowrap text-base sm:text-[20px] font-black tracking-tight text-white [data-theme='light']_:text-purple-950">
          Intervexa <span className="text-purple-500">AI</span>
        </div>
        <div className="hidden sm:block whitespace-nowrap text-[10px] font-semibold text-slate-300 [data-theme='light']_:text-purple-700/80">
          Interview. Improve. Excel.
        </div>
      </div>
    </div>
  )
}
