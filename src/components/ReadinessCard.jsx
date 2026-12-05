import { TrendingUp, ArrowUp, Award } from 'lucide-react'

export default function ReadinessCard({ score = 87, delta = 5 }) {
  const r = 70
  const c = 2 * Math.PI * r
  const strokeOffset = c - (score / 100) * c

  return (
    <section
      className="card card-hover relative flex h-full flex-col justify-between p-5"
      style={{ background: 'var(--readiness-bg)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="grid h-8 w-8 place-items-center rounded-lg border"
            style={{
              background: 'var(--tile-bg)',
              borderColor: 'var(--tile-border)',
              color: 'var(--tile-text)',
            }}
          >
            <Award size={18} />
          </span>
          <h2 className="text-sm font-semibold tracking-wide text-slate-200">Interview Readiness</h2>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-500 shadow-sm">
          <ArrowUp size={12} strokeWidth={2.5} />
          +{delta}%
        </div>
      </div>

      {/* Circular Progress Gauge */}
      <div className="relative my-3 flex items-center justify-center">
        <div className="relative h-[160px] w-[160px]">
          <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id="readinessGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7c3aed" />
                <stop offset="50%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
              <filter id="gaugeGlow">
                <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#8b5cf6" floodOpacity="0.35" />
              </filter>
            </defs>
            {/* Background Track */}
            <circle
              cx="80"
              cy="80"
              r={r}
              fill="none"
              stroke="var(--readiness-track)"
              strokeWidth="11"
            />
            {/* Foreground Score */}
            <circle
              cx="80"
              cy="80"
              r={r}
              fill="none"
              stroke="url(#readinessGrad)"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={strokeOffset}
              filter="url(#gaugeGlow)"
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* Center Info */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="text-3xl font-black tracking-tight"
              style={{ color: 'var(--readiness-score)' }}
            >
              {score}%
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-500">
              Readiness
            </span>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="card rounded-xl p-2.5 text-center">
        <p className="text-xs font-medium text-slate-300">
          <span className="font-semibold text-emerald-500">
            Excellent progress!
          </span>{' '}
          Top 15% candidate rank.
        </p>
      </div>
    </section>
  )
}
