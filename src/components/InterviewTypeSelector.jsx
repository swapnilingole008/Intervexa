import { Check, Cpu, User, Briefcase, Monitor, Network } from 'lucide-react'

export const interviewTypes = [
  {
    id: 'Technical',
    desc: 'Core CS concepts, framework depth & architecture',
    recommended: true,
    icon: Cpu,
  },
  {
    id: 'Coding',
    desc: 'Live algorithms, data structures & edge cases',
    icon: Monitor,
  },
  {
    id: 'System Design',
    desc: 'Distributed systems, scaling, APIs & databases',
    icon: Network,
  },
  {
    id: 'Managerial',
    desc: 'Project ownership, leadership & conflict handling',
    icon: Briefcase,
  },
  {
    id: 'HR & Behavioral',
    desc: 'Culture fit, STAR method & career motivation',
    icon: User,
  },
]

export default function InterviewTypeSelector({ value, onChange }) {
  return (
    <section className="card card-hover flex h-full flex-col justify-between p-5">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-white">
            <span
              className="grid h-9 w-9 place-items-center rounded-xl border"
              style={{
                background: 'var(--tile-bg)',
                borderColor: 'var(--tile-border)',
                color: 'var(--tile-text)',
              }}
            >
              <Cpu size={19} />
            </span>
            <span>Select Interview Type</span>
          </h2>
          <span className="text-xs font-medium text-slate-400">Choose one format</span>
        </div>

        {/* Options Grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {interviewTypes.map(({ id, desc, recommended, icon: Icon }, idx) => {
            const isSelected = value === id || (id.startsWith(value) && value.length > 2)
            const isLastOdd = idx === interviewTypes.length - 1

            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                aria-pressed={isSelected}
                className={`opt group relative flex min-h-[76px] items-center gap-3.5 p-3.5 text-left transition-all ${
                  isLastOdd ? 'sm:col-span-2' : ''
                } ${isSelected ? 'sel ring-2 ring-purple-400/40' : ''}`}
              >
                {/* Icon Tile */}
                <div
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                    isSelected ? 'bg-white/20 text-white' : 'border'
                  }`}
                  style={
                    isSelected
                      ? undefined
                      : {
                          background: 'var(--tile-bg)',
                          borderColor: 'var(--tile-border)',
                          color: 'var(--tile-text)',
                        }
                  }
                >
                  <Icon size={22} strokeWidth={1.8} />
                </div>

                {/* Text Content */}
                <div className="min-w-0 flex-1 pr-6">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white group-hover:text-purple-600 transition-colors">
                      {id}
                    </span>
                    {recommended && (
                      <span className="rounded-full bg-purple-500/20 border border-purple-400/30 px-2 py-0.2 text-[10px] font-bold text-purple-600 shadow-sm">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-300 group-hover:text-slate-200">
                    {desc}
                  </p>
                </div>

                {/* Selection Checkmark */}
                {isSelected ? (
                  <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-white shadow-md">
                    <Check size={14} strokeWidth={3} style={{ color: '#6d28d9' }} />
                  </span>
                ) : (
                  <span className="absolute right-3 top-3 h-5 w-5 rounded-full border border-purple-400/30 transition-colors group-hover:border-purple-400" />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
