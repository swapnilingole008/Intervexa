import { BarChart3, Check } from 'lucide-react'

const levels = [
  {
    id: 'Easy',
    desc: 'Foundational concepts & straightforward scenarios',
    color: 'text-emerald-500',
    barCount: 1,
  },
  {
    id: 'Medium',
    desc: 'Standard corporate & product-based interview bar',
    color: 'text-purple-600',
    barCount: 2,
  },
  {
    id: 'Hard',
    desc: 'FAANG-level rigor, concurrency & complex scaling',
    color: 'text-rose-500',
    barCount: 3,
  },
]

export default function DifficultySelector({ value, onChange }) {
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
              <BarChart3 size={19} />
            </span>
            <span>Difficulty Level</span>
          </h2>
          <span className="text-xs font-medium text-slate-400">Question complexity</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {levels.map(({ id, desc, color, barCount }) => {
            const isSelected = value === id

            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                aria-pressed={isSelected}
                className={`opt group relative flex min-h-[82px] flex-col justify-between p-4 text-left transition-all ${
                  isSelected ? 'sel ring-2 ring-purple-400/40' : ''
                }`}
              >
                {/* Top Row: Difficulty name and bar indicators */}
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${isSelected ? 'text-white' : color}`}>
                    {id}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((b) => (
                      <span
                        key={b}
                        className={`h-3 w-1.5 rounded-full transition-all ${
                          b <= barCount
                            ? isSelected
                              ? 'bg-white'
                              : 'bg-purple-500'
                            : 'bg-purple-500/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Description */}
                <p className="mt-2 text-xs text-slate-300 group-hover:text-slate-200 line-clamp-2">
                  {desc}
                </p>

                {/* Selection Checkmark */}
                {isSelected && (
                  <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-white shadow-md">
                    <Check size={12} strokeWidth={3} style={{ color: '#6d28d9' }} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
