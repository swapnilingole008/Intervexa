import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  Video,
  Code2,
  BarChart3,
  BookOpen,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ShieldCheck,
  Sun,
  Moon,
  Play,
  Terminal,
  Cpu,
  Award,
  LogIn,
  UserPlus,
  Mail,
} from 'lucide-react'
import Logo from '../components/Logo.jsx'
import Robot from '../assets/illustrations/Robot.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../data/api.js'

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth()
  const nav = useNavigate()
  const [theme, setTheme] = useState(() => localStorage.getItem('iv-theme') || 'dark')
  const [scrolled, setScrolled] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [landingData, setLandingData] = useState({ metrics: [], companies: [] })

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
      setShowTop(window.scrollY > 280)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToSection = (e, id) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    const navOffset = 78
    const top = el.getBoundingClientRect().top + window.scrollY - navOffset
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('iv-theme', theme)
  }, [theme])

  useEffect(() => {
    api
      .getPublicLanding()
      .then((res) => {
        if (res) setLandingData(res)
      })
      .catch(() => {
        // Backend offline fallback displays empty metrics gracefully
      })
  }, [])

  const features = [
    {
      icon: Video,
      title: 'AI Mock Interview Studio',
      desc: 'Simulate Google, Meta, Amazon, and Microsoft technical, system design, and behavioral rounds tailored to your resume.',
      badge: 'Resume-Aware',
    },
    {
      icon: Code2,
      title: 'LeetCode-Style Coding Arena',
      desc: 'Practice curated algorithmic problems in Java, Python, C++, and JavaScript with Monaco Editor and AI progressive hints.',
      badge: '4 Languages',
    },
    {
      icon: BarChart3,
      title: 'Readiness & Speech Diagnostics',
      desc: 'Track readiness trajectories, STAR structure match, competency pillars, and target company hiring-bar alignment.',
      badge: 'ML Analytics',
    },
    {
      icon: BookOpen,
      title: 'Structured Learning Roadmaps',
      desc: 'Follow Blind 75, Distributed Systems, and Enterprise Java tracks with pattern cheatsheets and weekly milestones.',
      badge: 'Adaptive',
    },
  ]

  const steps = [
    { step: '01', title: 'Create Your Profile', desc: 'Sign up securely with encrypted credentials and upload your resume for personalized skill extraction.' },
    { step: '02', title: 'Train in Coding Arena', desc: 'Solve company-tagged DSA problems with progressive AI hints and real-time submission history.' },
    { step: '03', title: 'Run AI Mock Sessions', desc: 'Answer real interview questions calibrated to your experience level and target company rubric.' },
    { step: '04', title: 'Close Your Skill Gaps', desc: 'Inspect diagnostic scorecards and follow tailored learning paths until you clear the hiring bar.' },
  ]

  return (
    <div
      className="min-h-screen overflow-x-clip pt-[64px] sm:pt-[74px] transition-colors duration-300"
      style={{
        background: 'var(--layout-radial)',
        color: 'var(--text-main)',
      }}
    >
      {/* Public Top Navigation Bar — Transparent at top, solid background on scroll */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'border-b shadow-md' : 'border-b border-transparent shadow-none'
          }`}
        style={
          scrolled
            ? { backgroundColor: 'var(--side)', borderColor: 'var(--header-border)' }
            : { backgroundColor: 'transparent', borderColor: 'transparent' }
        }
      >
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-3 sm:px-6 lg:px-10 xl:px-12">
          <Link to="/" className="flex items-center shrink-0 min-w-0">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-semibold text-slate-300 md:flex">
            <a
              href="#features"
              onClick={(e) => scrollToSection(e, 'features')}
              className="hover:text-purple-500 transition-colors whitespace-nowrap"
            >
              Features
            </a>
            <a
              href="#workflow"
              onClick={(e) => scrollToSection(e, 'workflow')}
              className="hover:text-purple-500 transition-colors whitespace-nowrap"
            >
              How It Works
            </a>
            <a
              href="#security"
              onClick={(e) => scrollToSection(e, 'security')}
              className="hover:text-purple-500 transition-colors whitespace-nowrap"
            >
              Security & Stack
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Theme Toggle */}
            <div
              className="flex items-center rounded-xl border p-0.5 sm:p-1"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--input-border)',
              }}
            >
              <button
                onClick={() => setTheme('light')}
                aria-label="Light mode"
                className={`grid h-7 w-7 place-items-center rounded-lg transition-all ${theme === 'light'
                  ? 'bg-amber-400/25 text-amber-600 shadow-sm'
                  : 'text-slate-400 hover:text-purple-500'
                  }`}
              >
                <Sun size={14} />
              </button>
              <button
                onClick={() => setTheme('dark')}
                aria-label="Dark mode"
                className={`grid h-7 w-7 place-items-center rounded-lg transition-all ${theme === 'dark'
                  ? 'bg-purple-600/40 text-purple-200 shadow-sm'
                  : 'text-slate-400 hover:text-purple-500'
                  }`}
              >
                <Moon size={14} />
              </button>
            </div>

            {isAuthenticated ? (
              <button
                onClick={() => nav('/dashboard')}
                className="btn-grad keep-white flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-white shadow-lg"
                style={{ color: '#ffffff' }}
              >
                <span className="hidden sm:inline">Open Dashboard ({user?.first})</span>
                <span className="sm:hidden">Dashboard</span>
                <ArrowRight size={13} />
              </button>
            ) : (
              <>
                <Link
                  to="/signin"
                  className="btn-ghost flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold"
                >
                  <LogIn size={13} className="hidden sm:inline" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/signup"
                  className="btn-grad keep-white flex items-center gap-1 whitespace-nowrap rounded-full px-3 sm:px-5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-white shadow-lg"
                  style={{ color: '#ffffff' }}
                >
                  <UserPlus size={13} className="hidden sm:inline" />
                  <span>Sign Up</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-10 sm:pt-12 sm:pb-14">
        <div className="pointer-events-none absolute left-1/4 top-10 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="pointer-events-none absolute right-1/4 bottom-0 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy & CTAs */}
            <div className="space-y-6 lg:col-span-7">
              <div
                className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md"
                style={{
                  background: 'var(--hero-badge-bg)',
                  borderColor: 'var(--hero-badge-border)',
                  color: 'var(--hero-badge-text)',
                }}
              >
                <Sparkles size={14} className="text-purple-400" />
                <span>AI-Powered Mock Interviews & Coding Platform</span>
              </div>

              <h1 className="text-3xl font-black leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Ace Every{' '}
                <span className="bg-gradient-to-r from-purple-400 via-indigo-400 to-cyan-400 bg-clip-text text-transparent">
                  Technical Interview
                </span>{' '}
                Before Day One.
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base break-words">
                Intervexa AI unites realistic company-calibrated mock interviews, a Monaco-powered DSA coding workspace,
                contribution heatmaps, and diagnostic readiness analytics into one unified preparation suite.
              </p>

              {/* Primary Sign Up / Sign In CTAs */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="btn-grad group inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-xl"
                  >
                    <Play size={16} className="fill-white" />
                    <span>Continue to Dashboard</span>
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      className="btn-grad group inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-xl"
                    >
                      <span>Get Started Free — Sign Up</span>
                      <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                    <Link
                      to="/signin"
                      className="btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold"
                    >
                      <LogIn size={16} className="text-purple-400" />
                      <span>Sign In to Account</span>
                    </Link>
                  </>
                )}
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center gap-5 pt-3 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  BCrypt & AES-256 Protected
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  Java, Python, C++ & JS Workspace
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-500" />
                  Resume-Tailored Mock Questions
                </span>
              </div>
            </div>

            {/* Right Visual Showcase Card */}
            <div className="lg:col-span-5">
              <div
                className="card relative overflow-hidden rounded-3xl p-6 sm:p-8"
                style={{
                  background: 'var(--hero-bg)',
                  borderColor: 'var(--hero-border)',
                }}
              >
                <div className="flex items-center justify-between border-b border-purple-500/20 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-rose-500" />
                    <span className="h-3 w-3 rounded-full bg-amber-400" />
                    <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  </div>
                  <span className="rounded-full bg-purple-500/20 px-2.5 py-0.5 text-[10px] font-bold text-purple-400">
                    Live AI Evaluator
                  </span>
                </div>

                <div className="mt-5 flex flex-col items-center text-center">
                  <Robot laptop size={210} className="drop-shadow-[0_14px_24px_rgba(0,0,0,0.28)]" />
                  <div className="mt-4 w-full space-y-2.5 text-left">
                    <div className="rounded-2xl border border-purple-500/25 bg-purple-500/10 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <Cpu size={14} className="text-purple-400" />
                          System Design & DSA Readiness
                        </span>
                        <span className="font-mono font-black text-emerald-400">87%</span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-purple-500/20">
                        <div className="h-full w-[87%] rounded-full bg-gradient-to-r from-purple-500 to-cyan-400" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3">
                        <span className="text-[10px] text-slate-400 block">Coding Workspace</span>
                        <span className="font-bold text-white flex items-center gap-1 mt-0.5">
                          <Terminal size={13} className="text-purple-400" /> Monaco IDE
                        </span>
                      </div>
                      <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3">
                        <span className="text-[10px] text-slate-400 block">Company Match</span>
                        <span className="font-bold text-white flex items-center gap-1 mt-0.5">
                          <Award size={13} className="text-amber-400" /> FAANG Rubrics
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Database Metrics Row */}
          {landingData.metrics?.length > 0 && (
            <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {landingData.metrics.map((m) => (
                <div key={m.label} className="card card-hover rounded-2xl p-5 text-center">
                  <div className="text-2xl font-black text-white sm:text-3xl">{m.value}</div>
                  <div className="mt-1 text-xs font-semibold text-slate-400">{m.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Core Platform Features */}
      <section id="features" className="scroll-mt-20 mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-10 xl:px-12">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-purple-500">
            Everything In One Workspace
          </span>
          <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
            Built for Serious Engineering Candidates
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-300">
            From algorithm drills to behavioral STAR scoring, every metric persists directly to your candidate profile.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon
            return (
              <div key={f.title} className="card card-hover rounded-3xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className="grid h-11 w-11 place-items-center rounded-2xl border"
                    style={{
                      background: 'var(--tile-bg)',
                      borderColor: 'var(--tile-border)',
                      color: 'var(--tile-text)',
                    }}
                  >
                    <Icon size={22} />
                  </span>
                  <span className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-bold text-purple-500">
                    {f.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white">{f.title}</h3>
                <p className="text-xs leading-relaxed text-slate-300">{f.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Personalized Learning Path Showcase (Driven by Mock Interviews) */}
      <section className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-10 xl:px-12">
        <div className="card rounded-3xl p-5 sm:p-7 grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-1 text-[11px] font-bold text-purple-500">
              <Sparkles size={13} />
              <span>Mock-Interview Driven Roadmap</span>
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Personalized Learning Path Built From Every Mock Interview
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
              After each voice mock interview, Intervexa AI analyzes your rolling session summary, accuracy,
              conceptual depth, and knowledge gaps — then automatically prioritizes what you should practice next.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
              {[
                {
                  title: 'Gap-First Sequencing',
                  desc: 'Weak and unanswered concepts from your interview automatically rise to the top of your study queue.',
                },
                {
                  title: 'Adaptive Difficulty Steps',
                  desc: 'Start with prerequisite fundamentals when stuck, then progress into intermediate & system-level depth.',
                },
                {
                  title: 'Curated Pattern Cheatsheets',
                  desc: 'Pair weak topics with concise DSA patterns, Big-O trade-offs, and targeted coding problems.',
                },
                {
                  title: 'Real PDF Progress Reports',
                  desc: 'Track score improvements across sessions with evidence-backed company readiness metrics.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-3.5 space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">{item.desc}</p>
                </div>
              ))}
            </div>


          </div>

          {/* Right: Visual Adaptive Feedback Loop Card */}
          <div className="lg:col-span-6 space-y-3.5">
            <div
              className="rounded-2xl border p-4 sm:p-5 space-y-3"
              style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">Sample Adaptive Study Snapshot</span>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                  Synced with Mock Results
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-500">
                  Strong: Java OOP &amp; REST APIs
                </span>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-500">
                  Revise: HashMap Collisions
                </span>
                <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-500">
                  Gap: Caching Basics
                </span>
              </div>

              <div className="space-y-3 pt-1">
                {[
                  { label: '01 • Sliding Window & Hashing Drills', tag: 'Priority High', pct: 68, bar: 'from-purple-500 to-indigo-500' },
                  { label: '02 • Core Java Collections & Complexity', tag: 'In Progress', pct: 45, bar: 'from-amber-500 to-orange-500' },
                  { label: '03 • Foundational Caching & API Trade-Offs', tag: 'Unlocked Next', pct: 25, bar: 'from-cyan-500 to-blue-500' },
                  { label: '04 • Behavioral STAR & Mock Re-Check', tag: 'Recommended', pct: 12, bar: 'from-emerald-500 to-teal-500' },
                ].map((m) => (
                  <div key={m.label} className="space-y-1.5 rounded-xl border border-purple-500/15 bg-purple-500/5 p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-white truncate">{m.label}</span>
                      <span className="shrink-0 text-[10px] font-semibold text-purple-500">{m.tag}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-purple-500/15">
                      <div className={`h-full rounded-full bg-gradient-to-r ${m.bar}`} style={{ width: `${m.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-purple-500/15 pt-3 text-[11px]">
                <span className="text-slate-400">Next milestone unlocked after mock review</span>
                <span className="font-bold text-emerald-500 shrink-0">4 / 4 Stages Tracked</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="scroll-mt-20 mx-auto max-w-[1600px] px-4 py-5 sm:px-6 lg:px-10 xl:px-12">
        <div className="card rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-purple-500">
                Candidate Workflow
              </span>
              <h2 className="mt-1 text-2xl font-black text-white">From Setup to Offer Ready</h2>
            </div>

          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((st) => (
              <div
                key={st.step}
                className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-4 space-y-1.5"
              >
                <span className="font-mono text-xs font-black text-purple-500">STEP {st.step}</span>
                <h3 className="text-sm font-bold text-white">{st.title}</h3>
                <p className="text-xs leading-relaxed text-slate-300">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security & Final CTA Banner — Compact horizontal 2-column layout (zero wasted space!) */}
      <section id="security" className="scroll-mt-20 mx-auto max-w-[1600px] px-4 pt-4 pb-8 sm:px-6 lg:px-10 xl:px-12">
        <div
          className="card relative overflow-hidden rounded-3xl p-6 sm:p-8"
          style={{
            background: 'var(--hero-bg)',
            borderColor: 'var(--hero-border)',
          }}
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 flex flex-col sm:flex-row items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                <ShieldCheck size={24} />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-black text-white sm:text-2xl">
                  Ready to Benchmark Your Interview Skills?
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Your account, resume metadata, coding submissions, and interview transcripts are protected with
                  BCrypt password hashing, HMAC-SHA256 session tokens, and AES-256-GCM encryption.
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold">
                  {['BCrypt Hashing', 'HMAC-SHA256 JWT', 'AES-256-GCM', 'SMTP OTP Verified'].map((badge) => (
                    <span
                      key={badge}
                      className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2.5 py-0.5 text-purple-500"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="btn-grad keep-white inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white shadow-xl"
                    style={{ color: '#ffffff' }}
                  >
                    <span>Go to Dashboard</span>
                    <ArrowRight size={16} />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      className="btn-grad keep-white inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white shadow-xl"
                      style={{ color: '#ffffff' }}
                    >
                      <UserPlus size={16} />
                      <span>Create Free Account</span>
                    </Link>
                    <Link
                      to="/signin"
                      className="btn-ghost inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                    >
                      <LogIn size={16} />
                      <span>Sign In</span>
                    </Link>
                  </>
                )}
              </div>
              <p className="text-[11px] font-medium text-slate-400">
                Free to start • Private candidate workspace • Instant AI feedback
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="border-t border-purple-500/15 pt-8 pb-20"
        style={{ backgroundColor: 'var(--side)' }}
      >
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
            {/* Brand */}
            <div className="md:col-span-5 space-y-3">
              <Logo />
              <p className="max-w-sm text-xs sm:text-sm leading-relaxed text-slate-300">
                AI-powered mock interviews, coding arena, and personalized learning paths designed
                to help candidates prepare with confidence.
              </p>
            </div>

            {/* Quick Links */}
            <div className="md:col-span-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-purple-500">
                Quick Links
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm font-medium text-slate-300">
                <li>
                  <a
                    href="#features"
                    onClick={(e) => scrollToSection(e, 'features')}
                    className="transition hover:text-purple-500"
                  >
                    Features
                  </a>
                </li>
                <li>
                  <a
                    href="#workflow"
                    onClick={(e) => scrollToSection(e, 'workflow')}
                    className="transition hover:text-purple-500"
                  >
                    How It Works
                  </a>
                </li>
                <li>
                  <a
                    href="#security"
                    onClick={(e) => scrollToSection(e, 'security')}
                    className="transition hover:text-purple-500"
                  >
                    Security &amp; Stack
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Us */}
            <div className="md:col-span-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-purple-500">
                Contact Us
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Have questions, feedback, or need support? Reach out to our team directly.
              </p>
              <a
                href="mailto:intervexa.ai.official@gmail.com"
                className="inline-flex items-center gap-2.5 rounded-xl border border-purple-500/20 bg-purple-500/10 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white transition hover:border-purple-500/40 hover:bg-purple-500/15 break-all"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-purple-500/20 text-purple-500">
                  <Mail size={15} />
                </span>
                <span>intervexa.ai.official@gmail.com</span>
              </a>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-purple-500/15 pt-5 text-xs text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} Intervexa AI. All rights reserved.</p>
            <p>AI Mock Interview &amp; Coding Practice Platform</p>
          </div>
        </div>
      </footer>

      {/* Scroll to Top Button (visible only after scrolling down) */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        title="Back to top"
        className={`btn-grad keep-white fixed bottom-5 left-1/2 -translate-x-1/2 z-50 grid h-11 w-11 sm:h-12 sm:w-12 place-items-center rounded-full shadow-[0_10px_28px_rgba(124,77,255,0.45)] transition-all duration-300 ${showTop
          ? 'opacity-100 translate-y-0 pointer-events-auto hover:scale-105'
          : 'opacity-0 translate-y-4 pointer-events-none'
          }`}
        style={{ color: '#ffffff' }}
      >
        <ArrowUp size={20} />
      </button>
    </div>
  )
}
