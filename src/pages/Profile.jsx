import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  User,
  Mail,
  MapPin,
  Calendar,
  Linkedin,
  Github,
  Globe,
  Edit3,
  Share2,
  CheckCircle2,
  Flame,
  Trophy,
  Star,
  Award,
  Code2,
  Video,
  Clock,
  Sparkles,
  ChevronRight,
  TrendingUp,
  X,
  Check,
  Shield,
  Layers,
  ArrowUpRight,
  Zap,
} from 'lucide-react'
import { api } from '../data/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Avatar from '../assets/avatars/Avatar.jsx'

export default function Profile() {
  const { refreshUser } = useAuth()
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [selectedYear, setSelectedYear] = useState(2026)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [copiedToast, setCopiedToast] = useState(false)
  const [hoveredDay, setHoveredDay] = useState(null)
  const [anchorRect, setAnchorRect] = useState(null)
  const [tooltipCoords, setTooltipCoords] = useState({ left: 0, top: 0, arrowLeft: 100 })
  const tooltipRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!hoveredDay) return
    const clearHover = () => {
      setHoveredDay(null)
      setAnchorRect(null)
    }
    window.addEventListener('scroll', clearHover, true)
    window.addEventListener('resize', clearHover)
    return () => {
      window.removeEventListener('scroll', clearHover, true)
      window.removeEventListener('resize', clearHover)
    }
  }, [hoveredDay])

  useLayoutEffect(() => {
    if (!hoveredDay || !anchorRect || !tooltipRef.current) return
    const tipRect = tooltipRef.current.getBoundingClientRect()
    const pad = 12
    const anchorCenterX = anchorRect.left + anchorRect.width / 2
    const idealLeft = anchorCenterX - tipRect.width / 2
    const safeLeft = Math.max(pad, Math.min(window.innerWidth - tipRect.width - pad, idealLeft))
    const idealTop = anchorRect.bottom + 8
    const safeTop = Math.min(idealTop, Math.max(pad, window.innerHeight - tipRect.height - pad))
    const arrowLeft = Math.max(14, Math.min(tipRect.width - 14, anchorCenterX - safeLeft))
    setTooltipCoords({ left: safeLeft, top: safeTop, arrowLeft })
  }, [hoveredDay, anchorRect])

  useEffect(() => {
    setLoading(true)
    api
      .getProfile(selectedYear)
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [selectedYear, refreshTrigger])

  const profile = data?.profile || {
    name: '',
    username: '',
    headline: '',
    bio: '',
    email: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: '',
    memberSince: '',
    skills: [],
  }
  const completion = data?.completion ?? 0
  const codingStats = data?.codingStats || {
    totalSolved: 0,
    totalAvailable: 0,
    overallPercentage: 0,
    easy: { solved: 0, total: 0, percentage: 0 },
    medium: { solved: 0, total: 0, percentage: 0 },
    hard: { solved: 0, total: 0, percentage: 0 },
    acceptanceRate: '0.0%',
    totalSubmissions: 0,
    currentStreak: 0,
    longestStreak: 0,
  }
  const heatmapData = data?.heatmap || { year: selectedYear, totalContributions: 0, weeks: [] }
  const topicSkills = data?.topicSkills || []
  const interviewPerf = data?.interviewPerformance || {
    totalInterviews: 0,
    averageScore: 0,
    bestScore: 0,
    interviewReadiness: 0,
    delta: 0,
    breakdown: [],
    history: [],
  }
  const achievements = data?.achievements || []
  const recentActivities = data?.recentActivities || []

  const [editForm, setEditForm] = useState({
    name: '',
    headline: '',
    bio: '',
    email: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: '',
    avatarUrl: '',
  })
  const [photoError, setPhotoError] = useState('')

  const handlePhotoSelect = (file) => {
    setPhotoError('')
    if (!file) return
    if (!/^image\/(png|jpeg|webp|jpg)$/.test(file.type)) {
      setPhotoError('Please choose a PNG, JPG, or WebP image.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError('Image must be under 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setEditForm((prev) => ({ ...prev, avatarUrl: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    try {
      await api.updateProfile(editForm)
      await refreshUser().catch(() => {})
      setIsEditModalOpen(false)
      setRefreshTrigger((v) => v + 1)
    } catch {
      // ignore
    }
  }

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href)
    setCopiedToast(true)
    setTimeout(() => setCopiedToast(false), 2500)
  }

  // Month labels & month-wise grouped heatmap blocks (MUST be declared before any early return)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  const monthlyHeatmap = useMemo(() => {
    const dayMap = {}
    ;(heatmapData.weeks || []).forEach((week) => {
      week.forEach((day) => {
        if (day.inYear && day.date) {
          dayMap[day.date] = day
        }
      })
    })

    return months.map((label, monthIdx) => {
      const daysInMonth = new Date(selectedYear, monthIdx + 1, 0).getDate()
      const firstDay = new Date(selectedYear, monthIdx, 1)
      // Monday = 0 .. Sunday = 6
      const leadingEmpty = (firstDay.getDay() + 6) % 7
      const weeks = []
      let currentWeek = Array.from({ length: leadingEmpty }, () => null)
      let monthContributions = 0

      for (let d = 1; d <= daysInMonth; d++) {
        const mm = String(monthIdx + 1).padStart(2, '0')
        const dd = String(d).padStart(2, '0')
        const key = `${selectedYear}-${mm}-${dd}`
        const cell = dayMap[key] || {
          date: key,
          formattedDate: new Date(selectedYear, monthIdx, d).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          count: 0,
          totalSubmissions: 0,
          problemsSolved: 0,
          intensity: 0,
          inYear: true,
        }
        monthContributions += cell.count || 0
        currentWeek.push(cell)
        if (currentWeek.length === 7) {
          weeks.push(currentWeek)
          currentWeek = []
        }
      }

      if (currentWeek.length > 0) {
        while (currentWeek.length < 7) currentWeek.push(null)
        weeks.push(currentWeek)
      }

      return { label, monthIdx, weeks, monthContributions }
    })
  }, [heatmapData, selectedYear])

  if (loading && !data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {copiedToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xl animate-fade-in">
          <Check size={16} />
          <span>Profile link copied to clipboard!</span>
        </div>
      )}

      {/* 1. PROFILE HEADER */}
      <div className="card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-purple-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Avatar & Info */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative">
              <Avatar size={96} className="ring-4 ring-purple-500/30 shadow-xl" />
              <span
                className="absolute bottom-1 right-1 h-5 w-5 rounded-full border-2 border-slate-900 bg-emerald-500 shadow-md"
                title="Active Candidate"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-black text-white">{profile.name}</h1>
                <span className="font-mono text-xs font-semibold text-purple-400">@{profile.username}</span>
                <span className="rounded-full border border-purple-500/30 bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-bold text-purple-300">
                  Pro Candidate
                </span>
              </div>

              <p className="text-xs sm:text-sm font-medium text-slate-300 max-w-xl">{profile.headline}</p>

              {/* Meta information tags */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                <div className="flex items-center gap-1.5">
                  <MapPin size={13} className="text-purple-400" />
                  <span>{profile.location}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail size={13} className="text-purple-400" />
                  <span>{profile.email}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar size={13} className="text-purple-400" />
                  <span>Member since {profile.memberSince}</span>
                </div>
              </div>

              {/* Social / Portfolio Links */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {profile.linkedin && (
                  <a
                    href={profile.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 text-xs font-semibold text-purple-300 hover:border-purple-400 hover:text-white transition-colors"
                  >
                    <Linkedin size={13} />
                    <span>LinkedIn</span>
                  </a>
                )}
                {profile.github && (
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 text-xs font-semibold text-purple-300 hover:border-purple-400 hover:text-white transition-colors"
                  >
                    <Github size={13} />
                    <span>GitHub</span>
                  </a>
                )}
                {profile.portfolio && (
                  <a
                    href={profile.portfolio}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 text-xs font-semibold text-purple-300 hover:border-purple-400 hover:text-white transition-colors"
                  >
                    <Globe size={13} />
                    <span>Portfolio</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons & Profile Completion Gauge */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-4 border-t lg:border-t-0 lg:border-l border-purple-500/15 pt-4 lg:pt-0 lg:pl-6">
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                onClick={() => {
                  setPhotoError('')
                  setEditForm({
                    name: profile.name,
                    headline: profile.headline,
                    bio: profile.bio,
                    email: profile.email,
                    location: profile.location,
                    linkedin: profile.linkedin,
                    github: profile.github,
                    portfolio: profile.portfolio,
                    avatarUrl: profile.avatarUrl || '',
                  })
                  setIsEditModalOpen(true)
                }}
                className="btn-grad keep-white flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-bold text-white shadow-md"
                style={{ color: '#ffffff' }}
              >
                <Edit3 size={14} />
                <span>Edit Profile</span>
              </button>
            </div>

            {/* Profile Completion Indicator */}
            <div className="flex items-center gap-3 rounded-2xl bg-purple-500/5 border border-purple-500/10 p-2.5 px-3.5">
              <div className="relative h-10 w-10">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-purple-500/15"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-purple-500"
                    strokeDasharray={`${completion}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white">
                  {completion}%
                </span>
              </div>
              <div>
                <p className="text-[11px] font-bold text-white">Profile Strength</p>
                <p className="text-[10px] text-slate-400">All key info verified</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CODING STATISTICS & DIFFICULTY DISTRIBUTION */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Overall Solved with Circular Progress */}
        <div className="card flex flex-col justify-between rounded-3xl p-6 lg:col-span-1">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                  <Code2 size={18} />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-white">Coding Problem Stats</h2>
                  <p className="text-[11px] text-slate-400">LeetCode-style metrics</p>
                </div>
              </div>
              <Link
                to="/coding-practice"
                className="flex items-center gap-1 text-xs font-semibold text-purple-400 hover:underline"
              >
                <span>Practice</span>
                <ChevronRight size={13} />
              </Link>
            </div>

            {/* Circular Progress Gauge */}
            <div className="my-6 flex flex-col items-center justify-center">
              <div className="relative h-40 w-40">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                  {/* Background Circle */}
                  <path
                    className="text-purple-500/15"
                    strokeWidth="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  {/* Progress Stroke */}
                  <path
                    className="text-purple-500"
                    strokeDasharray={`${codingStats.overallPercentage}, 100`}
                    strokeWidth="3"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-3xl font-black text-white">{codingStats.totalSolved}</span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    / {codingStats.totalAvailable} Solved
                  </span>
                  <span className="mt-0.5 rounded-full bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-400">
                    {codingStats.overallPercentage}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Metrics Footer */}
          <div className="grid grid-cols-3 gap-2 border-t border-purple-500/15 pt-4 text-center">
            <div>
              <span className="text-[10px] font-semibold text-slate-400">Submissions</span>
              <p className="mt-0.5 text-sm font-bold text-white">{codingStats.totalSubmissions}</p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400">Acceptance</span>
              <p className="mt-0.5 text-sm font-bold text-indigo-400">{codingStats.acceptanceRate}</p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400">Max Streak</span>
              <p className="mt-0.5 text-sm font-bold text-orange-400">{codingStats.longestStreak}d</p>
            </div>
          </div>
        </div>

        {/* Difficulty Breakdown (Easy, Medium, Hard) */}
        <div className="card flex flex-col justify-between rounded-3xl p-6 lg:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">Difficulty Distribution</h2>
                <p className="text-[11px] text-slate-400">Breakdown across Easy, Medium, and Hard tier problems</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-orange-400 font-bold">
                <Flame size={15} />
                <span>{codingStats.currentStreak} Days Active Streak</span>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {/* Easy Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-emerald-400">Easy</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono">
                      {codingStats.easy.solved} / {codingStats.easy.total}
                    </span>
                    <span className="text-slate-400">({codingStats.easy.percentage}%)</span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-500/15">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                    style={{ width: `${codingStats.easy.percentage}%` }}
                  />
                </div>
              </div>

              {/* Medium Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-amber-400">Medium</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono">
                      {codingStats.medium.solved} / {codingStats.medium.total}
                    </span>
                    <span className="text-slate-400">({codingStats.medium.percentage}%)</span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-amber-500/15">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-700"
                    style={{ width: `${codingStats.medium.percentage}%` }}
                  />
                </div>
              </div>

              {/* Hard Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-rose-400">Hard</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono">
                      {codingStats.hard.solved} / {codingStats.hard.total}
                    </span>
                    <span className="text-slate-400">({codingStats.hard.percentage}%)</span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-rose-500/15">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all duration-700"
                    style={{ width: `${codingStats.hard.percentage}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-purple-500/5 border border-purple-500/10 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                <Sparkles size={18} />
              </span>
              <div className="text-xs">
                <p className="font-bold text-white">AI Algorithmic Readiness Assessment</p>
                <p className="text-slate-400">
                  Strong coverage in Arrays & Hash Maps. Recommend tackling more Tree & Dynamic Programming Hard questions
                  to maximize FAANG interview pass rates.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. CODING CONTRIBUTION HEATMAP (CALENDAR HEATMAP) */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">Coding Activity Heatmap</h2>
              <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-bold text-purple-400">
                {heatmapData.totalContributions} accepted submissions in {selectedYear}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              GitHub/LeetCode-style 12-month calendar derived from actual accepted coding submissions
            </p>
          </div>

          {/* Year Switcher (2026 only) */}
          <div className="flex items-center gap-2">
            {[2026].map((yr) => (
              <button
                key={yr}
                onClick={() => setSelectedYear(yr)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                  selectedYear === yr
                    ? 'btn-grad text-white shadow-md'
                    : 'btn-ghost text-slate-400 hover:text-white'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {/* Compact Month-Wise Heatmap (No month borders, just squares) */}
        <div className="overflow-x-auto pb-2">
          <div className="flex items-start gap-3 min-w-max">
            {/* Day Labels */}
            <div className="flex flex-col justify-between text-[9px] font-semibold text-slate-500 pr-1 pt-5 h-[112px]">
              <span>Mon</span>
              <span>Wed</span>
              <span>Fri</span>
            </div>

            {monthlyHeatmap.map((m) => (
              <div key={m.label} className="flex flex-col items-start">
                <span className="mb-1.5 text-[10px] font-semibold text-slate-400">
                  {m.label}
                </span>
                <div className="flex gap-[3px]">
                  {m.weeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-[3px]">
                      {week.map((day, dIdx) => {
                        if (!day) {
                          return <div key={dIdx} className="h-[11px] w-[11px] opacity-0" />
                        }

                        let bgClass = 'bg-purple-500/10 border border-purple-500/20'
                        if (day.intensity === 1) bgClass = 'bg-purple-900/60 border border-purple-800/60'
                        if (day.intensity === 2) bgClass = 'bg-purple-700/80 border border-purple-600/80'
                        if (day.intensity === 3) bgClass = 'bg-purple-500 border border-purple-400'
                        if (day.intensity === 4) bgClass = 'bg-purple-400 border border-purple-300 shadow-sm shadow-purple-400/50'

                        return (
                          <div
                            key={dIdx}
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect()
                              const estWidth = 210
                              const pad = 12
                              const centerX = rect.left + rect.width / 2
                              const safeLeft = Math.max(
                                pad,
                                Math.min(window.innerWidth - estWidth - pad, centerX - estWidth / 2)
                              )
                              setAnchorRect({
                                left: rect.left,
                                top: rect.top,
                                right: rect.right,
                                bottom: rect.bottom,
                                width: rect.width,
                                height: rect.height,
                              })
                              setTooltipCoords({
                                left: safeLeft,
                                top: rect.bottom + 8,
                                arrowLeft: Math.max(14, Math.min(estWidth - 14, centerX - safeLeft)),
                              })
                              setHoveredDay(day)
                            }}
                            onMouseLeave={() => {
                              setHoveredDay(null)
                              setAnchorRect(null)
                            }}
                            className={`h-[11px] w-[11px] rounded-[2px] cursor-pointer transition-transform hover:scale-125 ${bgClass}`}
                          />
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Heatmap Footer & Legend */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs border-t border-purple-500/10 pt-3">
          <span className="text-[11px] text-slate-400">
            Arranged month-wise (Jan - Dec). Hover over any square for daily submission breakdowns.
          </span>

          {/* Legend */}
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
            <span>Less</span>
            <div className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-500/10 border border-purple-500/20" />
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-900/60 border border-purple-800/60" />
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-700/80 border border-purple-600/80" />
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-500 border border-purple-400" />
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-400 border border-purple-300 shadow-sm" />
            </div>
            <span>More</span>
          </div>
        </div>

        {/* Floating Tooltip rendered in portal below hovered square */}
        {hoveredDay &&
          createPortal(
            <div
              ref={tooltipRef}
              className="fixed z-[9999] pointer-events-none min-w-[205px] max-w-[250px] rounded-xl border p-3 text-xs shadow-2xl"
              style={{
                left: `${tooltipCoords.left}px`,
                top: `${tooltipCoords.top}px`,
                backgroundColor: 'var(--side)',
                borderColor: 'rgba(139, 92, 246, 0.45)',
                color: 'var(--text-main)',
                boxShadow: '0 14px 34px rgba(2, 6, 23, 0.32)',
              }}
            >
              {/* Pointer triangle pointing up toward the hovered square */}
              <div
                className="absolute -top-1.5 h-3 w-3 -translate-x-1/2 rotate-45 border-l border-t"
                style={{
                  left: `${tooltipCoords.arrowLeft}px`,
                  backgroundColor: 'var(--side)',
                  borderColor: 'rgba(139, 92, 246, 0.45)',
                }}
              />
              <p className="relative font-bold text-xs" style={{ color: 'var(--tile-text)' }}>
                {hoveredDay.formattedDate}
              </p>
              <div className="relative mt-2 space-y-1 text-[11px] font-medium">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--text-sub)' }}>
                    <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
                    Problems solved
                  </span>
                  <span className="font-bold font-mono" style={{ color: 'var(--text-main)' }}>
                    {hoveredDay.problemsSolved ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--text-sub)' }}>
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                    Total submissions
                  </span>
                  <span className="font-bold font-mono" style={{ color: 'var(--text-main)' }}>
                    {hoveredDay.totalSubmissions ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--text-sub)' }}>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Accepted
                  </span>
                  <span className="font-bold font-mono" style={{ color: 'var(--text-main)' }}>
                    {hoveredDay.count ?? 0}
                  </span>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>

      {/* 4. TOPIC-WISE CODING SKILLS & RADAR / PROGRESS BARS */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h2 className="text-base font-bold text-white">DSA Topic Skills & Proficiency</h2>
            <p className="text-xs text-slate-400">
              Evaluation across 10 major algorithmic classifications
            </p>
          </div>
          <span className="text-xs font-semibold text-purple-400">Verified by Intervexa AI</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {topicSkills.map((t) => (
            <div
              key={t.topic}
              className="card rounded-2xl p-4 transition-all hover:border-purple-500/40 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{t.topic}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                    t.level === 'Master'
                      ? 'bg-purple-500/20 text-purple-300'
                      : t.level === 'Proficient'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {t.level}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between text-xs">
                <span className="font-mono text-white font-bold">
                  {t.solved} <span className="text-[10px] text-slate-400">/ {t.total}</span>
                </span>
                <span className="font-semibold text-purple-400">{t.percentage}%</span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-purple-500/10">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${t.percentage}%`,
                    background:
                      t.percentage >= 75
                        ? 'linear-gradient(90deg, #8b5cf6, #a855f7)'
                        : t.percentage >= 50
                        ? 'linear-gradient(90deg, #10b981, #059669)'
                        : 'linear-gradient(90deg, #f59e0b, #d97706)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. INTERVIEW PERFORMANCE & READINESS */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
              <Video size={18} />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">AI Mock Interview Performance</h2>
              <p className="text-xs text-slate-400">
                Behavioral, Technical, Communication, and System Design readiness
              </p>
            </div>
          </div>
          <Link
            to="/mock-interview"
            className="btn-grad flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md"
          >
            <Video size={14} />
            <span>Launch Mock Interview</span>
          </Link>
        </div>

        {/* Score Overview */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4 mb-6">
          <div className="card rounded-2xl p-4">
            <span className="text-[10px] font-semibold text-slate-400">Mock Interviews</span>
            <div className="mt-1 text-2xl font-black text-white">{interviewPerf.totalInterviews}</div>
            <span className="mt-1 block text-[10px] text-emerald-400">+2 this month</span>
          </div>

          <div className="card rounded-2xl p-4">
            <span className="text-[10px] font-semibold text-slate-400">Average Score</span>
            <div className="mt-1 text-2xl font-black text-purple-400">{interviewPerf.averageScore}%</div>
            <span className="mt-1 block text-[10px] text-purple-300">Top 15% percentile</span>
          </div>

          <div className="card rounded-2xl p-4">
            <span className="text-[10px] font-semibold text-slate-400">Best Interview Score</span>
            <div className="mt-1 text-2xl font-black text-emerald-400">{interviewPerf.bestScore}%</div>
            <span className="mt-1 block text-[10px] text-slate-400">Google Mock SDE II</span>
          </div>

          <div className="card rounded-2xl p-4">
            <span className="text-[10px] font-semibold text-slate-400">Interview Readiness</span>
            <div className="mt-1 text-2xl font-black text-indigo-400">{interviewPerf.interviewReadiness}%</div>
            <span className="mt-1 block text-[10px] text-emerald-400">+{interviewPerf.delta}% growth</span>
          </div>
        </div>

        {/* Skill Dimensions Progress Bars */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Core Evaluation Pillars</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {interviewPerf.breakdown.map((item) => (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-300">{item.label}</span>
                  <span className="font-mono text-white">{item.score}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-purple-500/10">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${item.score}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6. ACHIEVEMENTS & BADGES */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Trophy size={18} />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">Achievements & Badges</h2>
              <p className="text-xs text-slate-400">
                Unlock honors through consistent coding streaks, problem milestones, and mock interviews
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-amber-400">
            {achievements.filter((a) => a.unlocked).length} of {achievements.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {achievements.map((badge) => (
            <div
              key={badge.id}
              className={`card flex flex-col justify-between rounded-2xl p-4 text-center transition-all ${
                badge.unlocked
                  ? 'hover:border-purple-500/50 hover:-translate-y-1'
                  : 'opacity-40 grayscale hover:grayscale-0'
              }`}
            >
              <div>
                <div
                  className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${
                    badge.tier === 'Gold'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : badge.tier === 'Diamond'
                      ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                      : badge.tier === 'Silver'
                      ? 'bg-slate-400/20 text-slate-300 border border-slate-400/30'
                      : 'bg-orange-700/20 text-orange-400 border border-orange-700/30'
                  }`}
                >
                  <Award size={22} />
                </div>

                <h4 className="text-xs font-bold text-white line-clamp-1">{badge.title}</h4>
                <p className="mt-1 text-[10px] text-slate-400 line-clamp-2">{badge.desc}</p>
              </div>

              <div className="mt-3 border-t border-purple-500/10 pt-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                    badge.unlocked ? 'bg-purple-500/15 text-purple-300' : 'bg-slate-700/30 text-slate-500'
                  }`}
                >
                  {badge.unlocked ? badge.unlockedAt || 'Unlocked' : 'Locked'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7. UNIFIED RECENT ACTIVITY TIMELINE */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-purple-400" />
            <h2 className="text-base font-bold text-white">Recent Activity & Submissions</h2>
          </div>
          <Link
            to="/coding-practice"
            className="text-xs font-semibold text-purple-400 hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <ChevronRight size={13} />
          </Link>
        </div>

        <div className="space-y-3">
          {recentActivities.map((act) => (
            <div
              key={act.id}
              className="flex items-center justify-between rounded-2xl bg-purple-500/5 border border-purple-500/10 p-4 transition-all hover:bg-purple-500/10"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                  <Code2 size={16} />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">{act.title}</p>
                  <p className="text-[11px] text-slate-400">{act.meta}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-block text-[11px] text-slate-500">{act.time}</span>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                  {act.badge}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* EDIT PROFILE MODAL (Portaled for full-screen blur!) */}
      {isEditModalOpen && (
        createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="card w-full max-w-xl overflow-hidden rounded-3xl p-6 shadow-2xl" style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}>
            <div className="flex items-center justify-between border-b border-purple-500/15 pb-4">
              <div className="flex items-center gap-2">
                <Edit3 size={18} className="text-purple-400" />
                <h3 className="text-base font-bold text-white">Edit Developer Profile</h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4 max-h-[75vh] overflow-y-auto pr-1">
              {/* Profile Photo Upload */}
              <div className="flex items-center gap-4 rounded-2xl border border-purple-500/15 bg-purple-500/5 p-3.5">
                <Avatar size={64} src={editForm.avatarUrl} className="ring-2 ring-purple-500/40" />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-xs font-bold text-white">Profile Photo</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="btn-grad keep-white cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold" style={{ color: '#ffffff' }}>
                      Upload Photo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          handlePhotoSelect(e.target.files?.[0])
                          e.target.value = ''
                        }}
                      />
                    </label>
                    {editForm.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setEditForm((prev) => ({ ...prev, avatarUrl: '' }))}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/20"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400">PNG, JPG, or WebP (max 2 MB)</p>
                  {photoError && <p className="text-[11px] font-semibold text-rose-400">{photoError}</p>}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Full Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Professional Headline</label>
                <input
                  type="text"
                  value={editForm.headline}
                  onChange={(e) => setEditForm({ ...editForm, headline: e.target.value })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Bio</label>
                <textarea
                  rows={3}
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">Location</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300">LinkedIn URL</label>
                  <input
                    type="url"
                    value={editForm.linkedin}
                    onChange={(e) => setEditForm({ ...editForm, linkedin: e.target.value })}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">GitHub URL</label>
                  <input
                    type="url"
                    value={editForm.github}
                    onChange={(e) => setEditForm({ ...editForm, github: e.target.value })}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300">Portfolio URL</label>
                  <input
                    type="url"
                    value={editForm.portfolio}
                    onChange={(e) => setEditForm({ ...editForm, portfolio: e.target.value })}
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-purple-400"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-purple-500/15">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-grad rounded-xl px-5 py-2 text-xs font-bold text-white shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
        )
      )}
    </div>
  )
}
