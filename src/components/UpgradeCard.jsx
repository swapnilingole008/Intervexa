import { Crown, ArrowRight } from 'lucide-react'

export default function UpgradeCard() {
  return (
    <div
      className="card-hover relative overflow-hidden rounded-2xl border p-3.5 text-center shadow-sm"
      style={{
        background: 'var(--upgrade-card-bg)',
        borderColor: 'var(--upgrade-card-border)',
      }}
    >
      {/* Background radial highlight */}
      <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-24 w-24 rounded-full bg-amber-400/15 blur-xl" />

      {/* Header with glowing crown */}
      <div className="relative flex items-center justify-center gap-1.5 text-xs font-bold text-amber-500">
        <Crown size={16} className="fill-amber-400 text-amber-400 animate-pulse" />
        <span className="text-white">Upgrade to Pro</span>
      </div>

      <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
        Unlock unlimited AI mock simulations, personalized FAANG roadmaps & detailed analytics.
      </p>

      <button className="btn-grad group mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-white shadow-md">
        <span>Get Pro Access</span>
        <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
      </button>
    </div>
  )
}
