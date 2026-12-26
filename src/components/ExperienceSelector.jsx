import { Briefcase, GraduationCap, Check } from 'lucide-react'

const opts = [
  {
    id: 'Fresher',
    label: 'Fresher / Entry Level',
    exp: '0 - 1 Years',
    desc: 'Foundational concepts, data structures & university projects',
    icon: GraduationCap,
  },
  {
    id: 'Experienced',
    label: 'Experienced Professional',
    exp: '2+ Years',
    desc: 'Production architecture, scaling challenges & system design',
    icon: Briefcase,
  },
]

export default function ExperienceSelector({ value, onChange }) {
  return (
    <section className="card card-hover flex h-full flex-col justify-between p-5">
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
              <Briefcase size={19} />
            </span>
            <span>Experience Level</span>
          </h2>
          <span className="text-xs font-medium text-slate-400">Sets difficulty baseline</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {opts.map(({ id, label, exp, desc, icon: Icon }) => {
            const isSelected = value === id

            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                aria-pressed={isSelected}
                className={`opt group relative flex min-h-[82px] items-center gap-3.5 p-4 text-left transition-all ${
                  isSelected ? 'sel ring-2 ring-purple-400/40' : ''
                }`}
              >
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

                <div className="min-w-0 flex-1 pr-6">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white group-hover:text-purple-600 transition-colors">
                      {label}
                    </span>
                  </div>
                  <span className="inline-block mt-0.5 text-xs font-semibold text-purple-600">
                    {exp}
                  </span>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-300 group-hover:text-slate-200">
                    {desc}
                  </p>
                </div>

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
