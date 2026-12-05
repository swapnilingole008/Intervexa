import { Star, ArrowRight, Code2, Target, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function RecommendedPractice({ item }) {
  const nav = useNavigate()
  const title = item?.title || 'Arrays & Hashing Masterclass'
  const badge = item?.badge || 'DSA Focus'
  const difficulty = item?.difficulty || 'Medium'
  const description = item?.description || 'Curated algorithmic problems asked by Google & Meta.'
  const problemId = item?.problemId || 1

  return (
    <section className="card card-hover relative flex flex-col justify-between overflow-hidden p-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white sm:text-base">
          <Star size={18} className="fill-amber-400 text-amber-400" />
          <span>Recommended For You</span>
        </h2>
        <button
          onClick={() => nav('/learning-path')}
          className="group flex items-center gap-1 text-xs font-semibold text-purple-600 hover:text-purple-700 transition-colors"
        >
          <span>View All</span>
          <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Primary Recommended Practice Box */}
      <div
        className="relative mt-3 overflow-hidden rounded-xl border p-4 transition-all"
        style={{
          background: 'var(--practice-box-bg)',
          borderColor: 'var(--practice-box-border)',
        }}
      >
        <Code2
          size={84}
          className="pointer-events-none absolute -bottom-4 -right-2 text-purple-600/10"
          strokeWidth={1.5}
        />
        <div className="flex items-start gap-3.5">
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border shadow-sm"
            style={{
              background: 'var(--tile-bg)',
              borderColor: 'var(--tile-border)',
              color: 'var(--tile-text)',
            }}
          >
            <Target size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-purple-500/15 border border-purple-400/25 px-2 py-0.5 text-[10px] font-bold text-purple-600">
                {badge}
              </span>
              <span className="rounded-full bg-amber-400/15 border border-amber-400/25 px-2 py-0.5 text-[10px] font-bold text-amber-500">
                {difficulty}
              </span>
            </div>
            <h3 className="mt-1 text-sm font-bold text-white">{title}</h3>
            <p className="mt-0.5 text-xs text-slate-300">{description}</p>
          </div>
        </div>

        <button
          onClick={() => nav(`/coding-practice/problem/${problemId}`)}
          className="btn-grad group mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white shadow-md"
        >
          <span>Practice Now</span>
          <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Secondary recommendation */}
      <div
        className="mt-3 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
        style={{
          background: 'var(--subbox-bg)',
          borderColor: 'var(--subbox-border)',
        }}
      >
        <div className="flex items-center gap-2 text-slate-300">
          <Sparkles size={14} className="text-purple-500" />
          <span>Explore full LeetCode-style Problem Library</span>
        </div>
        <button
          onClick={() => nav('/coding-practice')}
          className="font-semibold text-purple-600 hover:underline"
        >
          Open
        </button>
      </div>
    </section>
  )
}
