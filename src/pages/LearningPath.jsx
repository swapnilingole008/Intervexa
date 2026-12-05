import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronDown,
  Play,
  Lock,
  Zap,
  Code2,
  Check,
  ArrowRight,
  FileText,
  Flame,
  GraduationCap,
} from 'lucide-react'
import { api } from '../data/api.js'

export default function LearningPath() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expandedStages, setExpandedStages] = useState({ 1: true, 2: true, 3: true, 4: false })
  const [activeCheatsheet, setActiveCheatsheet] = useState(null)
  const [enrollToast, setEnrollToast] = useState(null)

  const loadData = () => {
    api
      .getLearningPath()
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const curriculum = data?.curriculum || []

  const toggleStage = (stageNum) => {
    setExpandedStages((prev) => ({ ...prev, [stageNum]: !prev[stageNum] }))
  }

  const handleEnroll = async (slug, title) => {
    try {
      await api.enrollTrack(slug)
      setEnrollToast(`Enrolled in "${title}"!`)
      setTimeout(() => setEnrollToast(null), 3000)
      loadData()
    } catch (err) {
      setEnrollToast(err.message || 'Enrollment failed')
      setTimeout(() => setEnrollToast(null), 3000)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-10">
      {enrollToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xl animate-fade-in">
          <Check size={16} />
          <span>{enrollToast}</span>
        </div>
      )}

      {/* 1. Header Banner & Active Track Summary */}
      <div className="card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-purple-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-600">
              <GraduationCap size={14} />
              <span>Personalized Candidate Learning Paths</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl text-white">
              Interview Curriculum &amp; Skill Roadmap
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-300">
              Master structured algorithmic patterns, distributed system design, and behavioral storytelling.
              Curriculums automatically track your database submission history.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-4 rounded-2xl border p-4 backdrop-blur-xl sm:gap-6"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)' }}
          >
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                Active Streak
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Flame size={18} className="text-amber-500 fill-amber-500" />
                <span className="font-mono text-xl font-black text-white">{data?.streak ?? 0} Days</span>
              </div>
            </div>

            <div className="h-8 w-px bg-purple-500/20" />

            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                Track Completion
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <CheckCircle2 size={18} className="text-emerald-500" />
                <span className="font-mono text-xl font-black text-white">{data?.completionPct ?? 0}%</span>
              </div>
            </div>

            <div className="h-8 w-px bg-purple-500/20" />

            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                Hours Invested
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Clock size={18} className="text-purple-600" />
                <span className="font-mono text-xl font-black text-white">{data?.hoursInvested || '0.0h'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. AI Diagnostic Gap Recommendation Alert */}
      <div className="card card-hover relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-500/30">
              <Sparkles size={20} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
                  AI Diagnostic Insight
                </span>
                <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-600">
                  Readiness Score: 87%
                </span>
              </div>
              <h3 className="mt-0.5 text-sm font-bold text-white sm:text-base">
                Target Gap Detected: Dynamic Programming (2D Grids)
              </h3>
              <p className="mt-1 text-xs text-slate-300 max-w-2xl">
                ML diagnostic projections indicate targeted practice in 2D memoization and Knapsack patterns will elevate your FAANG onsite readiness score above 90%.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleEnroll('dp-mastery', 'Dynamic Programming & Recursion Sprint')}
              className="btn-grad flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md"
            >
              <Zap size={14} />
              <span>Enroll in AI Sprint</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Active Enrolled Track Deep-Dive */}
      <div className="card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-purple-500/15 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-bold text-purple-600">
                Active Enrolled Track
              </span>
              <span className="text-xs text-slate-400">Targeting Google &amp; Meta Onsite</span>
            </div>
            <h2 className="text-xl font-black text-white">Blind 75 &amp; FAANG Algorithmic Patterns</h2>
            <p className="text-xs text-slate-400">
              Progress updates live as you solve problems in the Coding Workspace.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs font-bold text-white block">
                {data?.clearedProblems ?? 0} of {data?.totalProblems ?? 9} Core Problems Cleared
              </span>
              <div className="mt-1.5 h-2 w-36 overflow-hidden rounded-full bg-purple-500/15">
                <div
                  className="h-full rounded-full bg-purple-600 transition-all"
                  style={{ width: `${data?.completionPct ?? 0}%` }}
                />
              </div>
            </div>
            <Link
              to="/coding-practice/problem/11"
              className="btn-grad flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-md shrink-0"
            >
              <Play size={14} />
              <span>Resume Active Problem</span>
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          {curriculum.map((stage) => {
            const isExpanded = !!expandedStages[stage.stageNumber]
            const isCompleted = stage.status === 'completed'
            const isInProgress = stage.status === 'in-progress'
            const isLocked = stage.status === 'locked'

            return (
              <div
                key={stage.stageNumber}
                className={`overflow-hidden rounded-2xl border transition-all ${
                  isInProgress
                    ? 'border-purple-500/40 bg-purple-500/5'
                    : isCompleted
                    ? 'border-emerald-500/25 bg-emerald-500/5'
                    : 'border-purple-500/15 bg-white/[0.01]'
                }`}
              >
                <button
                  onClick={() => toggleStage(stage.stageNumber)}
                  className="w-full flex items-center justify-between p-4 sm:p-5 text-left focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-xl text-xs font-bold ${
                        isCompleted
                          ? 'bg-emerald-500/20 text-emerald-500'
                          : isInProgress
                          ? 'bg-purple-500/20 text-purple-600'
                          : 'bg-slate-500/20 text-slate-400'
                      }`}
                    >
                      {isCompleted ? <Check size={16} /> : isLocked ? <Lock size={14} /> : stage.stageNumber}
                    </span>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{stage.stageTitle}</h3>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            isCompleted
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : isInProgress
                              ? 'bg-purple-500/20 text-purple-600'
                              : isLocked
                              ? 'bg-slate-500/15 text-slate-400'
                              : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          {isCompleted ? 'Completed' : isInProgress ? 'Active Stage' : isLocked ? 'Locked' : 'Up Next'}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {stage.modules.length} Modules • {stage.progress}% Completed
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden sm:block text-right">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-purple-500/10">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isCompleted ? 'bg-emerald-500' : 'bg-purple-500'
                          }`}
                          style={{ width: `${stage.progress}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-slate-400">
                      {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-purple-500/15 p-4 sm:p-5 space-y-3">
                    {stage.modules.map((mod) => (
                      <div
                        key={mod.id}
                        className={`card card-hover rounded-2xl p-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between transition-all ${
                          mod.active ? 'ring-2 ring-purple-500/40 bg-purple-500/10' : ''
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{mod.title}</span>
                            {mod.completed && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/15 px-2 py-0.5 rounded">
                                <CheckCircle2 size={12} />
                                <span>Mastered</span>
                              </span>
                            )}
                            {mod.active && (
                              <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-600">
                                Current Focus
                              </span>
                            )}
                            {mod.locked && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-500/15 px-2 py-0.5 rounded">
                                <Lock size={11} />
                                <span>Locked</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-300">{mod.description}</p>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-1">
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              <span>{mod.duration}</span>
                            </span>
                            <span>•</span>
                            <span>
                              {mod.solvedCount} of {mod.totalProblems} Solved
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                          {mod.cheatsheet && (
                            <button
                              onClick={() => setActiveCheatsheet(mod.cheatsheet)}
                              className="btn-ghost flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                            >
                              <FileText size={13} />
                              <span>Pattern Cheatsheet</span>
                            </button>
                          )}

                          {(mod.problems || []).map((p) => (
                            <Link
                              key={p.id}
                              to={`/coding-practice/problem/${p.id}`}
                              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                                p.solved
                                  ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                                  : 'btn-grad text-white shadow-sm'
                              }`}
                            >
                              <Code2 size={13} />
                              <span>{p.title}</span>
                              {p.solved ? <Check size={12} /> : <ArrowRight size={12} />}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 4. Pattern Cheatsheet Modal */}
      {activeCheatsheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-lg rounded-3xl border p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-bold text-purple-600">
                  Concept Cheatsheet &amp; Mental Model
                </span>
                <h3 className="mt-1 text-lg font-bold text-white">{activeCheatsheet.title}</h3>
                <p className="font-mono text-xs text-purple-400 mt-0.5">{activeCheatsheet.bigO}</p>
              </div>
              <button
                onClick={() => setActiveCheatsheet(null)}
                className="rounded-xl border p-1.5 text-slate-400 hover:text-white"
                style={{ borderColor: 'var(--input-border)' }}
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-4 space-y-2 text-xs">
              <h5 className="font-bold text-white">Core Architectural Takeaway</h5>
              <p className="text-slate-300 leading-relaxed">{activeCheatsheet.takeaway}</p>
            </div>

            <div className="space-y-1.5 text-xs">
              <h5 className="font-bold text-white">Reference Code Template</h5>
              <pre
                className="rounded-2xl border p-4 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre"
                style={{
                  background: '#0b1021',
                  color: '#e2e8f0',
                  borderColor: 'rgba(139, 92, 246, 0.35)',
                }}
              >
                <code className="keep-white" style={{ color: '#e2e8f0' }}>{activeCheatsheet.codeSnippet}</code>
              </pre>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveCheatsheet(null)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
              <Link
                to="/coding-practice"
                onClick={() => setActiveCheatsheet(null)}
                className="btn-grad rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md flex items-center gap-1.5"
              >
                <Code2 size={14} />
                <span>Practice Problems</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
