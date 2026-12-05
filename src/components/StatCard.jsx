import * as Icons from 'lucide-react'
import { ChevronRight } from 'lucide-react'

const tones = {
  violet: {
    bg: 'bg-violet-600/20 text-violet-400 border-violet-500/30',
    stroke: '#8b5cf6',
  },
  amber: {
    bg: 'bg-amber-500/20 text-amber-500 border-amber-500/30',
    stroke: '#f59e0b',
  },
  blue: {
    bg: 'bg-blue-600/20 text-blue-400 border-blue-500/30',
    stroke: '#6366f1',
  },
  teal: {
    bg: 'bg-teal-500/20 text-teal-400 border-teal-500/30',
    stroke: '#0d9488',
  },
}

function Spark({ data, color, id }) {
  const w = 96
  const h = 42
  const max = Math.max(...data)
  const min = Math.min(...data)
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 8)])
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')

  return (
    <div className="shrink-0">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-[88px] overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.45" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export default function StatCard({ stat, index }) {
  const Icon = Icons[stat.icon] || Icons.Activity
  const t = tones[stat.tone] || tones.blue

  return (
    <div
      tabIndex={0}
      role="button"
      className="card card-hover group relative flex w-full min-w-0 cursor-pointer flex-col justify-between overflow-hidden p-4 text-left focus:outline-none focus:ring-2 focus:ring-purple-400/40"
    >
      {/* Top row: Icon and Chevron */}
      <div className="flex items-center justify-between">
        <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${t.bg} shadow-sm transition-transform duration-200 group-hover:scale-105`}>
          <Icon size={22} />
        </div>
        <div className="flex items-center gap-1 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-purple-600">
          <ChevronRight size={16} />
        </div>
      </div>

      {/* Middle row: Stat value and Sparkline */}
      <div className="mt-3 flex items-end justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-2xl font-black tracking-tight text-white group-hover:text-purple-600 transition-colors">
            {stat.value}
          </div>
          <div className="mt-1 truncate text-xs font-semibold uppercase tracking-wider text-slate-400">
            {stat.label}
          </div>
        </div>
        <Spark data={stat.data} color={t.stroke} id={`sp${index}`} />
      </div>

      {/* Bottom row: trend indicator */}
      {stat.change && (
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-purple-500/10 pt-2 text-[11px] font-medium text-emerald-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="truncate">{stat.change}</span>
        </div>
      )}
    </div>
  )
}
