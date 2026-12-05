import { useState, useRef, useEffect } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from 'recharts'
import { BarChart3, ChevronDown, Check } from 'lucide-react'

const periods = { '3': 'Last 3 Months', '6': 'Last 6 Months', '12': 'Last 12 Months' }

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="card rounded-xl border border-purple-400/30 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
        <div className="font-semibold text-slate-300">{label} Performance</div>
        <div className="mt-1 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-purple-500" />
          <span className="font-bold text-white text-sm">{payload[0].value}% Readiness</span>
        </div>
      </div>
    )
  }
  return null
}

export default function PerformanceChart({ performanceData = {}, skills = [] }) {
  const [period, setPeriod] = useState('6')
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const series = performanceData[period] || []
  const data = series.map(([m, v]) => ({ m, v }))

  return (
    <section className="card card-hover relative flex flex-col justify-between p-5">
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-purple-600/20 text-purple-400">
            <BarChart3 size={20} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">Performance Overview</h2>
            <p className="text-xs text-slate-300">Readiness trajectory and skill breakdown</p>
          </div>
        </div>

        {/* Period Selector Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setOpen((v) => !v)}
            className="btn-ghost flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-slate-200"
          >
            <span>{periods[period]}</span>
            <ChevronDown size={14} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="card absolute right-0 z-30 mt-1.5 w-44 overflow-hidden rounded-xl p-1.5 shadow-2xl backdrop-blur-xl">
              {Object.entries(periods).map(([k, v]) => (
                <button
                  key={k}
                  onClick={() => {
                    setPeriod(k)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                    k === period
                      ? 'bg-purple-600/20 text-purple-600 font-bold'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <span>{v}</span>
                  {k === period && <Check size={14} className="text-purple-600" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart and Skills Grid */}
      <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-center">
        <div className="h-[210px] w-full min-w-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 15, right: 12, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="performanceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
                  <stop offset="80%" stopColor="#6366f1" stopOpacity={0.05} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(147,51,234,0.12)" vertical={false} />
              <XAxis dataKey="m" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="v"
                stroke="#7c3aed"
                strokeWidth={2.5}
                fill="url(#performanceGradient)"
                dot={{ r: 4, fill: '#8b5cf6', stroke: '#ffffff', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#a855f7', stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Skills Progress Breakdown */}
        <div className="flex shrink-0 flex-col justify-center gap-3 border-t border-white/10 pt-4 md:w-[220px] md:border-l md:border-t-0 md:pl-5 md:pt-0">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Competency Breakdown
          </div>
          {skills.map((s) => (
            <div key={s.label} className="group">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate text-slate-200">{s.label}</span>
                <span className="font-bold text-white ml-2">{s.value}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${s.value}%`, backgroundColor: s.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
