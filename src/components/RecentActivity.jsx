import { Clock, Video, Network, Code2, ArrowRight, ExternalLink } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const iconMap = {
  Video,
  Network,
  Code2,
}

export default function RecentActivity({ activities = [] }) {
  const nav = useNavigate()

  return (
    <section className="card card-hover relative flex flex-col justify-between overflow-hidden p-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className="grid h-8 w-8 place-items-center rounded-lg border"
            style={{
              background: 'var(--tile-bg)',
              borderColor: 'var(--tile-border)',
              color: 'var(--tile-text)',
            }}
          >
            <Clock size={18} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-white sm:text-base">Recent Activity</h2>
            <p className="text-xs text-slate-300">Your latest mock sessions and evaluation results</p>
          </div>
        </div>
        <button
          onClick={() => nav('/interview-history')}
          className="group flex items-center gap-1 text-xs font-semibold text-purple-600 hover:text-purple-700 transition-colors"
        >
          <span>History</span>
          <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Activities List */}
      <div className="mt-4 flex flex-col gap-2.5">
        {activities.length === 0 ? (
          <div className="rounded-xl border border-purple-500/15 bg-purple-500/5 p-5 text-center text-xs text-slate-400">
            No mock interview sessions completed yet. Start your first AI mock interview!
          </div>
        ) : (
          activities.map((act) => {
            const Icon = iconMap[act.icon] || Video
            const isPassed = act.score >= 80

            return (
              <div
                key={act.id}
                className="card group flex flex-col gap-3 rounded-xl p-3.5 transition-all hover:border-purple-400 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border"
                    style={{
                      background: 'var(--tile-bg)',
                      borderColor: 'var(--tile-border)',
                      color: 'var(--tile-text)',
                    }}
                  >
                    <Icon size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white group-hover:text-purple-600 transition-colors truncate">
                        {act.title}
                      </span>
                      <span className="rounded-md border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-600">
                        {act.company}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span>{act.role}</span>
                      <span>•</span>
                      <span>{act.date}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                        isPassed
                          ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-500'
                          : 'border-amber-500/30 bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {act.score}%
                    </span>
                    <span className="hidden text-xs text-slate-400 md:inline">{act.status}</span>
                  </div>

                  <button
                    onClick={() => nav('/interview-history')}
                    className="btn-ghost flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
                  >
                    <span>Report</span>
                    <ExternalLink size={12} />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}
