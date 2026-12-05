import { useNavigate } from 'react-router-dom'
import { Play, ArrowRight, BarChart3, Sparkles } from 'lucide-react'
import Robot from '../assets/illustrations/Robot.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function WelcomeBanner({ readinessScore = 87, readinessDelta = 5 }) {
  const nav = useNavigate()
  const { user } = useAuth()
  const firstName = user?.first || user?.name?.split(' ')[0] || 'Candidate'

  return (
    <section
      className="card card-hover relative flex min-h-[220px] flex-col justify-between overflow-hidden p-6 sm:p-8"
      style={{
        background: 'var(--hero-bg)',
        borderColor: 'var(--hero-border)',
      }}
    >
      {/* Background glow effects */}
      <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-purple-500/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-48 w-48 rounded-full bg-indigo-500/15 blur-2xl" />

      {/* Floating pill badge */}
      <div className="relative z-10 flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-md shadow-sm"
          style={{
            background: 'var(--hero-badge-bg)',
            borderColor: 'var(--hero-badge-border)',
            color: 'var(--hero-badge-text)',
          }}
        >
          <Sparkles size={13} className="text-purple-400" />
          AI-Powered Interview Coach
        </span>
      </div>

      {/* Main content */}
      <div className="relative z-10 mt-3 max-w-[540px]">
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
          Welcome Back,{' '}
          <span className="bg-gradient-to-r from-purple-500 via-indigo-400 to-purple-600 bg-clip-text text-transparent font-black">
            {firstName}!
          </span>
        </h1>
        <p className="mt-2 text-sm text-slate-300 sm:text-base">
          Ready to ace your upcoming interviews? Your current readiness score is trending{' '}
          <span className="font-bold text-emerald-500">+{readinessDelta}%</span> this week.
        </p>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3.5">
          <button
            onClick={() => nav('/mock-interview')}
            className="btn-grad group inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg"
          >
            <Play size={16} className="fill-white transition-transform group-hover:scale-110" />
            <span>Start New Interview</span>
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </button>
          <button
            onClick={() => nav('/performance')}
            className="btn-ghost inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
          >
            <BarChart3 size={17} className="text-purple-400" />
            <span>View Progress</span>
          </button>
        </div>
      </div>

      {/* Floating stat card on top right (large screens) */}
      <div className="card pointer-events-none absolute right-6 top-6 z-10 hidden rounded-xl px-4 py-2.5 backdrop-blur-md xl:block">
        <div className="text-xs font-medium text-slate-400">Target Goal</div>
        <div className="mt-0.5 text-sm font-bold text-purple-600">
          FAANG Readiness {readinessScore}%
        </div>
      </div>

      {/* Robot illustration */}
      <div className="pointer-events-none absolute -bottom-3 right-2 hidden md:block md:w-[220px] lg:right-6 lg:w-[250px] xl:right-10 xl:w-[270px]">
        <Robot laptop size={270} className="w-full h-auto drop-shadow-[0_10px_20px_rgba(0,0,0,0.18)]" />
      </div>
    </section>
  )
}
