import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Code2,
  Flame,
  CheckCircle2,
  Trophy,
  Search,
  Sparkles,
  BookOpen,
  Calendar,
  ChevronRight,
  Star,
  Clock,
  Zap,
  Filter,
  ArrowUpDown,
  ExternalLink,
  RotateCcw,
  Eye,
  Check,
  ChevronLeft,
  X,
  Target,
  Award,
  Cpu,
} from 'lucide-react'
import { api } from '../data/api.js'

export default function CodingPractice() {
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') || ''
  const [activeTab, setActiveTab] = useState(initialSearch ? 'problems' : 'dashboard')
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const [topics, setTopics] = useState([])
  const [companies, setCompanies] = useState([])

  const [search, setSearch] = useState(initialSearch)

  useEffect(() => {
    const q = searchParams.get('search')
    if (q !== null) {
      setSearch(q)
      if (q) setActiveTab('problems')
    }
  }, [searchParams])
  const [selectedDifficulty, setSelectedDifficulty] = useState('All')
  const [selectedTopic, setSelectedTopic] = useState('All')
  const [selectedCompany, setSelectedCompany] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [bookmarksOnly, setBookmarksOnly] = useState(false)
  const [sortBy, setSortBy] = useState('id')
  const [sortOrder, setSortOrder] = useState('asc')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const [selectedSubmission, setSelectedSubmission] = useState(null)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [selectedContest, setSelectedContest] = useState(null)
  const [showDailyHistory, setShowDailyHistory] = useState(false)

  const [stats, setStats] = useState({
    totalProblems: 0,
    solvedCount: 0,
    easy: { solved: 0, total: 0 },
    medium: { solved: 0, total: 0 },
    hard: { solved: 0, total: 0 },
    acceptanceRate: '0.0%',
    totalSubmissions: 0,
    currentStreak: 0,
    longestStreak: 0,
  })
  const [daily, setDaily] = useState(null)
  const [topicProgress, setTopicProgress] = useState([])
  const [contests, setContests] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [recommendedProblems, setRecommendedProblems] = useState([])
  const [problemData, setProblemData] = useState({ problems: [], total: 0, page: 1, totalPages: 1 })

  useEffect(() => {
    api
      .getCodingMeta()
      .then((m) => {
        if (m?.topics) setTopics(m.topics)
        if (m?.companies) setCompanies(m.companies)
      })
      .catch(() => { })
    api.getContestLeaderboard().then((l) => setLeaderboard(l || [])).catch(() => { })
  }, [])

  useEffect(() => {
    Promise.all([
      api.getCodingStatistics(),
      api.getDailyChallenge(),
      api.getTopicProgress(),
      api.getContests(),
      api.getCodingSubmissions(),
      api.getCodingRecommendations(),
    ])
      .then(([st, d, tp, c, subs, recs]) => {
        if (st) setStats(st)
        if (d) setDaily(d)
        if (tp) setTopicProgress(tp)
        if (c) setContests(c)
        if (subs) setSubmissions(subs)
        if (recs) setRecommendedProblems(recs)
      })
      .catch(() => { })
  }, [refreshTrigger])

  useEffect(() => {
    api
      .getCodingProblems({
        search,
        difficulty: selectedDifficulty,
        topic: selectedTopic,
        company: selectedCompany,
        status: selectedStatus,
        bookmarksOnly,
        sortBy,
        sortOrder,
        page,
        pageSize,
      })
      .then((res) => {
        if (res) setProblemData(res)
      })
      .catch(() => { })
  }, [search, selectedDifficulty, selectedTopic, selectedCompany, selectedStatus, bookmarksOnly, sortBy, sortOrder, page, refreshTrigger])

  const handleToggleBookmark = async (id, e) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      await api.toggleProblemBookmark(id)
      setRefreshTrigger((v) => v + 1)
    } catch {
      // ignore
    }
  }

  const handleContestRegister = async (id) => {
    try {
      await api.registerContest(id)
      setRefreshTrigger((v) => v + 1)
    } catch {
      // ignore
    }
  }

  const resetFilters = () => {
    setSearch('')
    setSelectedDifficulty('All')
    setSelectedTopic('All')
    setSelectedCompany('All')
    setSelectedStatus('All')
    setBookmarksOnly(false)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-600">
              <Sparkles size={13} />
              <span>LeetCode-Inspired Algorithmic Mastery</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl text-white">
              Coding Practice & Problem Explorer
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-300">
              Solve real-world algorithmic interview problems asked at Google, Amazon, Microsoft, and Meta.
              Practice in Java, Python, C++, and JavaScript with Monaco Editor and real-time execution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={`/coding-practice/problem/${daily?.problem?.id || 1}`}
              className="btn-grad inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-[1.02]"
            >
              <Zap size={16} />
              <span>Solve Daily Challenge</span>
            </Link>
            <button
              onClick={() => setActiveTab('problems')}
              className="btn-ghost inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors"
            >
              <Search size={15} />
              <span>Explore 450+ Problems</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="relative z-10 mt-6 flex flex-wrap gap-2 border-t border-purple-500/15 pt-4">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Code2 },
            { id: 'problems', label: 'Problem Library', icon: BookOpen, count: problemData.total },
            { id: 'contests', label: 'Contests', icon: Trophy, badge: 'Live' },
            { id: 'submissions', label: 'Coding History', icon: Clock, count: submissions.length },
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${active
                  ? 'btn-grad text-white shadow-md'
                  : 'text-slate-400 hover:bg-purple-500/10 hover:text-purple-600'
                  }`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-purple-500/15 text-purple-600'
                      }`}
                  >
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-black text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Key Statistics Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-slate-400">Total Problems</span>
              <div className="mt-1 text-2xl font-black text-white">{stats.totalProblems}</div>
              <span className="mt-1 block text-[10px] text-purple-500 font-medium">Curated Library</span>
            </div>

            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-slate-400">Problems Solved</span>
              <div className="mt-1 text-2xl font-black text-emerald-500">{stats.solvedCount}</div>
              <span className="mt-1 block text-[10px] text-slate-400">
                {Math.round((stats.solvedCount / stats.totalProblems) * 100)}% Completed
              </span>
            </div>

            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-emerald-400">Easy Solved</span>
              <div className="mt-1 text-2xl font-black text-emerald-400">{stats.easy.solved}</div>
              <span className="mt-1 block text-[10px] text-slate-400">of {stats.easy.total}</span>
            </div>

            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-amber-400">Medium Solved</span>
              <div className="mt-1 text-2xl font-black text-amber-400">{stats.medium.solved}</div>
              <span className="mt-1 block text-[10px] text-slate-400">of {stats.medium.total}</span>
            </div>

            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-rose-400">Hard Solved</span>
              <div className="mt-1 text-2xl font-black text-rose-400">{stats.hard.solved}</div>
              <span className="mt-1 block text-[10px] text-slate-400">of {stats.hard.total}</span>
            </div>

            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-slate-400">Acceptance Rate</span>
              <div className="mt-1 text-2xl font-black text-indigo-400">{stats.acceptanceRate}</div>
              <span className="mt-1 block text-[10px] text-slate-400">{stats.totalSubmissions} runs</span>
            </div>

            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-orange-400 flex items-center gap-1">
                <Flame size={12} className="text-orange-500" /> Current Streak
              </span>
              <div className="mt-1 text-2xl font-black text-orange-500">{stats.currentStreak} Days</div>
              <span className="mt-1 block text-[10px] text-emerald-500">Active today</span>
            </div>

            <div className="card rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="text-[10px] font-semibold text-purple-400 flex items-center gap-1">
                <Trophy size={12} className="text-purple-500" /> Max Streak
              </span>
              <div className="mt-1 text-2xl font-black text-purple-400">{stats.longestStreak} Days</div>
              <span className="mt-1 block text-[10px] text-slate-400">Personal best</span>
            </div>
          </div>

          {/* Daily Challenge & AI Recommended Problems */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Daily Coding Challenge */}
            <div className="card flex flex-col justify-between rounded-3xl p-6 lg:col-span-1 border-purple-500/20">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/15 text-orange-500">
                      <Flame size={18} />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-white">Daily Coding Challenge</h2>
                      <p className="text-[11px] text-slate-400">{daily?.date || 'Today'}</p>
                    </div>
                  </div>
                  {daily?.isCompleted ? (
                    <span className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                      <CheckCircle2 size={12} />
                      <span>Completed</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
                      <Clock size={12} />
                      <span>Pending</span>
                    </span>
                  )}
                </div>

                <div className="rounded-2xl border border-purple-500/10 bg-purple-500/5 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-purple-500">#{daily?.problem?.id || 1}</span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${daily?.problem?.difficulty === 'Easy'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : daily?.problem?.difficulty === 'Medium'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-rose-500/15 text-rose-400'
                        }`}
                    >
                      {daily?.problem?.difficulty || 'Medium'}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white hover:text-purple-500 transition-colors">
                    {daily?.problem?.title || 'Daily Challenge'}
                  </h3>

                  <p className="line-clamp-2 text-xs text-slate-400">{daily?.problem?.description || ''}</p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(daily?.problem?.topics || []).slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="rounded-lg border border-purple-500/15 bg-purple-500/10 px-2 py-0.5 text-[10px] font-medium text-purple-400"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <Link
                  to={`/coding-practice/problem/${daily?.problem?.id || 1}`}
                  className="btn-grad flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white shadow-md"
                >
                  <Zap size={14} />
                  <span>{daily?.isCompleted ? 'Solve Again' : 'Solve Challenge'}</span>
                </Link>
                <button
                  onClick={() => setShowDailyHistory(true)}
                  className="btn-ghost flex items-center justify-center rounded-xl px-3 py-2.5 text-xs font-semibold"
                  title="Daily Challenge History"
                >
                  <Calendar size={15} />
                </button>
              </div>
            </div>

            {/* AI Recommended Problems */}
            <div className="card flex flex-col justify-between rounded-3xl p-6 lg:col-span-2">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/15 text-purple-500">
                      <Sparkles size={18} />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-white">Recommended For You</h2>
                      <p className="text-[11px] text-slate-400">
                        Tailored using your weak topics, previous submissions & interview goals
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('problems')}
                    className="flex items-center gap-1 text-xs font-semibold text-purple-500 hover:underline"
                  >
                    <span>View all</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {recommendedProblems.map((prob) => (
                    <div
                      key={prob.id}
                      className="card rounded-2xl p-4 transition-all hover:border-purple-500/40 hover:-translate-y-0.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-bold text-purple-400">#{prob.id}</span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${prob.difficulty === 'Easy'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : prob.difficulty === 'Medium'
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-rose-500/15 text-rose-400'
                              }`}
                          >
                            {prob.difficulty}
                          </span>
                        </div>

                        <Link
                          to={`/coding-practice/problem/${prob.id}`}
                          className="block text-sm font-bold text-white hover:text-purple-400 transition-colors"
                        >
                          {prob.title}
                        </Link>

                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                          <span className="rounded bg-purple-500/10 px-1.5 py-0.5 text-purple-400 font-medium">
                            {prob.reason}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-purple-500/10 pt-2.5">
                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                          <span>Acc:</span>
                          <span className="font-semibold text-white">{prob.acceptance}</span>
                        </div>
                        <Link
                          to={`/coding-practice/problem/${prob.id}`}
                          className="btn-grad rounded-lg px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Solve Now
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Company Explorer Quick Chips */}
              <div className="mt-5 border-t border-purple-500/10 pt-4">
                <span className="text-xs font-semibold text-slate-400">Quick Filter by Target Company:</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {companies.slice(0, 8).map((comp) => {
                    const compName = typeof comp === 'object' && comp !== null ? comp.name : comp
                    return (
                      <button
                        key={compName}
                        onClick={() => {
                          setSelectedCompany(compName)
                          setActiveTab('problems')
                        }}
                        className="rounded-xl border border-purple-500/15 bg-purple-500/5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-purple-400 hover:text-purple-400 transition-colors"
                      >
                        {compName}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Topic-Wise Progress Grid (All 20 Topics) */}
          <div className="card rounded-3xl p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-6">
              <div>
                <h2 className="text-base font-bold text-white">Topic-Wise Coding Mastery</h2>
                <p className="text-xs text-slate-400">
                  Track your preparation across foundational and advanced algorithmic domains
                </p>
              </div>
              <span className="text-xs font-semibold text-purple-400">20 DSA Topics Tracked</span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
              {topicProgress.map((t) => (
                <div
                  key={t.topic}
                  onClick={() => {
                    setSelectedTopic(t.topic)
                    setActiveTab('problems')
                  }}
                  className="card group cursor-pointer rounded-2xl p-3.5 transition-all hover:border-purple-500/40 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-purple-400 transition-colors">
                      {t.topic}
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-slate-400">
                      {t.solved}/{t.total}
                    </span>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-purple-500/10">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(t.percentage, 8)}%`,
                        background:
                          t.percentage > 70
                            ? 'linear-gradient(90deg, #10b981, #059669)'
                            : t.percentage > 35
                              ? 'linear-gradient(90deg, #f59e0b, #d97706)'
                              : 'linear-gradient(90deg, #8b5cf6, #6366f1)',
                      }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">{t.level}</span>
                    <span className="font-semibold text-purple-400">{t.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROBLEM LIBRARY */}
      {activeTab === 'problems' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="card rounded-3xl p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search problem title, #ID or topic..."
                  className="w-full rounded-xl border py-2 pl-9 pr-8 text-xs outline-none transition-all focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--input-text)',
                  }}
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Quick Reset & Count */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-400">
                  Showing <strong className="text-white">{problemData.total}</strong> problems
                </span>
                <button
                  onClick={resetFilters}
                  className="btn-ghost flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <RotateCcw size={13} />
                  <span>Reset Filters</span>
                </button>
              </div>
            </div>

            {/* Filter Dropdowns & Selectors */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
              {/* Difficulty */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Difficulty</label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) => {
                    setSelectedDifficulty(e.target.value)
                    setPage(1)
                  }}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--input-text)',
                  }}
                >
                  <option value="All">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              {/* Topics (20 Topics) */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Topic</label>
                <select
                  value={selectedTopic}
                  onChange={(e) => {
                    setSelectedTopic(e.target.value)
                    setPage(1)
                  }}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--input-text)',
                  }}
                >
                  <option value="All">All Topics ({topics.length})</option>
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Companies (12 Companies) */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Company</label>
                <select
                  value={selectedCompany}
                  onChange={(e) => {
                    setSelectedCompany(e.target.value)
                    setPage(1)
                  }}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--input-text)',
                  }}
                >
                  <option value="All">All Companies ({companies.length})</option>
                  {companies.map((c) => {
                    const cName = typeof c === 'object' && c !== null ? c.name : c
                    return (
                      <option key={cName} value={cName}>
                        {cName}
                      </option>
                    )
                  })}
                </select>
              </div>

              {/* Status */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value)
                    setPage(1)
                  }}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-medium outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--input-text)',
                  }}
                >
                  <option value="All">All Statuses</option>
                  <option value="Solved">Solved</option>
                  <option value="Unsolved">Unsolved</option>
                </select>
              </div>

              {/* Bookmarks Toggle */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Favorites</label>
                <button
                  type="button"
                  onClick={() => {
                    setBookmarksOnly((v) => !v)
                    setPage(1)
                  }}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${bookmarksOnly
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                    : 'hover:bg-purple-500/10'
                    }`}
                  style={{
                    borderColor: bookmarksOnly ? undefined : 'var(--input-border)',
                    color: bookmarksOnly ? undefined : 'var(--input-text)',
                  }}
                >
                  <Star size={14} className={bookmarksOnly ? 'fill-amber-400 text-amber-400' : 'text-slate-400'} />
                  <span>{bookmarksOnly ? 'Bookmarked' : 'All Problems'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* LeetCode-Style Table Layout */}
          <div className="card overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-purple-500/15 bg-purple-500/5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3.5 pl-5 pr-2 w-12 text-center">Status</th>
                    <th
                      className="py-3.5 px-3 w-16 cursor-pointer hover:text-white"
                      onClick={() => {
                        setSortBy('id')
                        setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
                      }}
                    >
                      <div className="flex items-center gap-1">
                        <span>#</span>
                        <ArrowUpDown size={11} />
                      </div>
                    </th>
                    <th
                      className="py-3.5 px-3 cursor-pointer hover:text-white"
                      onClick={() => {
                        setSortBy('title')
                        setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
                      }}
                    >
                      <div className="flex items-center gap-1">
                        <span>Title</span>
                        <ArrowUpDown size={11} />
                      </div>
                    </th>
                    <th
                      className="py-3.5 px-3 w-28 cursor-pointer hover:text-white"
                      onClick={() => {
                        setSortBy('difficulty')
                        setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
                      }}
                    >
                      <div className="flex items-center gap-1">
                        <span>Difficulty</span>
                        <ArrowUpDown size={11} />
                      </div>
                    </th>
                    <th
                      className="py-3.5 px-3 w-28 cursor-pointer hover:text-white"
                      onClick={() => {
                        setSortBy('acceptance')
                        setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
                      }}
                    >
                      <div className="flex items-center gap-1">
                        <span>Acceptance</span>
                        <ArrowUpDown size={11} />
                      </div>
                    </th>
                    <th className="py-3.5 px-3">Topics & Tags</th>
                    <th className="py-3.5 px-3 hidden md:table-cell">Companies</th>
                    <th className="py-3.5 pr-5 pl-2 text-right w-24">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-500/10">
                  {problemData.problems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <Code2 size={36} className="mx-auto mb-2 text-slate-500" />
                        <p className="text-sm font-semibold">No problems match your current filters</p>
                        <button
                          onClick={resetFilters}
                          className="mt-3 text-xs font-semibold text-purple-400 hover:underline"
                        >
                          Clear all filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                    problemData.problems.map((prob) => (
                      <tr
                        key={prob.id}
                        className="group hover:bg-purple-500/5 transition-colors"
                      >
                        {/* Solved checkmark */}
                        <td className="py-3.5 pl-5 pr-2 text-center">
                          {prob.solved ? (
                            <CheckCircle2 size={16} className="mx-auto text-emerald-400" />
                          ) : (
                            <span className="inline-block h-2 w-2 rounded-full bg-slate-600 group-hover:bg-purple-400 transition-colors" />
                          )}
                        </td>

                        {/* Problem ID */}
                        <td className="py-3.5 px-3 font-mono font-medium text-slate-400">{prob.id}</td>

                        {/* Title & Bookmark */}
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => handleToggleBookmark(prob.id, e)}
                              className="text-slate-500 hover:text-amber-400 transition-colors"
                              title={prob.bookmarked ? 'Remove bookmark' : 'Bookmark problem'}
                            >
                              <Star
                                size={14}
                                className={prob.bookmarked ? 'fill-amber-400 text-amber-400' : ''}
                              />
                            </button>
                            <Link
                              to={`/coding-practice/problem/${prob.id}`}
                              className="font-semibold text-white group-hover:text-purple-400 transition-colors"
                            >
                              {prob.title}
                            </Link>
                            {prob.isDaily && (
                              <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[9px] font-bold text-orange-400">
                                Daily
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Difficulty */}
                        <td className="py-3.5 px-3">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${prob.difficulty === 'Easy'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : prob.difficulty === 'Medium'
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-rose-500/15 text-rose-400'
                              }`}
                          >
                            {prob.difficulty}
                          </span>
                        </td>

                        {/* Acceptance Rate */}
                        <td className="py-3.5 px-3 font-mono text-slate-300">{prob.acceptance}</td>

                        {/* Topic Tags */}
                        <td className="py-3.5 px-3">
                          <div className="flex flex-wrap gap-1">
                            {prob.topics.slice(0, 3).map((t) => (
                              <span
                                key={t}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedTopic(t)
                                }}
                                className="cursor-pointer rounded-md border border-purple-500/15 bg-purple-500/5 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:border-purple-400 hover:text-purple-400"
                              >
                                {t}
                              </span>
                            ))}
                            {prob.topics.length > 3 && (
                              <span className="text-[10px] text-slate-500">+{prob.topics.length - 3}</span>
                            )}
                          </div>
                        </td>

                        {/* Companies */}
                        <td className="py-3.5 px-3 hidden md:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {(prob.companies || []).slice(0, 2).map((c) => {
                              const cName = typeof c === 'object' && c !== null ? c.name : c
                              return (
                                <span
                                  key={cName}
                                  className="rounded-md bg-purple-500/10 px-1.5 py-0.5 text-[10px] text-purple-300"
                                >
                                  {cName}
                                </span>
                              )
                            })}
                            {(prob.companies?.length || 0) > 2 && (
                              <span className="text-[10px] text-slate-500">+{prob.companies.length - 2}</span>
                            )}
                          </div>
                        </td>

                        {/* Action Solve Button */}
                        <td className="py-3.5 pr-5 pl-2 text-right">
                          <Link
                            to={`/coding-practice/problem/${prob.id}`}
                            className="btn-grad inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white shadow-sm"
                          >
                            <span>{prob.solved ? 'Review' : 'Solve'}</span>
                            <ChevronRight size={12} />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar */}
            {problemData.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-purple-500/15 px-5 py-3">
                <span className="text-xs text-slate-400">
                  Page <strong className="text-white">{problemData.page}</strong> of{' '}
                  <strong className="text-white">{problemData.totalPages}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={problemData.page === 1}
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    className="btn-ghost flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                    <span>Prev</span>
                  </button>
                  {Array.from({ length: problemData.totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => setPage(num)}
                      className={`h-7 w-7 rounded-lg text-xs font-bold transition-colors ${problemData.page === num
                        ? 'btn-grad text-white'
                        : 'btn-ghost text-slate-400 hover:text-white'
                        }`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    disabled={problemData.page === problemData.totalPages}
                    onClick={() => setPage((p) => Math.min(p + 1, problemData.totalPages))}
                    className="btn-ghost flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CONTESTS */}
      {activeTab === 'contests' && (
        <div className="space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Intervexa Weekly & Biweekly Contests</h2>
              <p className="text-xs text-slate-400">
                Compete live with candidates worldwide, solve 4 algorithmic problems in 90 minutes & climb the global rank
              </p>
            </div>
            <button
              onClick={() => setShowLeaderboard(true)}
              className="btn-ghost flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <Trophy size={15} className="text-amber-400" />
              <span>View Global Leaderboard</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {contests.map((c) => (
              <div
                key={c.id}
                className="card flex flex-col justify-between rounded-3xl p-6 transition-all hover:border-purple-500/40"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-md px-2.5 py-0.5 text-[10px] font-bold ${c.status === 'Active'
                        ? 'bg-rose-500/15 text-rose-400 animate-pulse'
                        : c.status === 'Upcoming'
                          ? 'bg-indigo-500/15 text-indigo-400'
                          : 'bg-slate-500/15 text-slate-400'
                        }`}
                    >
                      {c.status.toUpperCase()}
                    </span>
                    <span className="text-[11px] font-mono text-purple-400">{c.duration}</span>
                  </div>

                  <h3 className="text-base font-bold text-white">{c.title}</h3>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <Calendar size={13} className="text-purple-400" />
                      <span>{c.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Code2 size={13} className="text-purple-400" />
                      <span>{c.problemCount ?? 4} Problems (800 Total Pts)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Award size={13} className="text-purple-400" />
                      <span>{(c.registeredCount ?? 0).toLocaleString()} Candidates Registered</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-purple-500/15 pt-4">
                  {c.status === 'Active' ? (
                    <Link
                      to="/coding-practice/problem/1"
                      className="btn-grad flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white shadow-lg"
                    >
                      <Zap size={14} />
                      <span>Enter Live Contest</span>
                    </Link>
                  ) : c.status === 'Upcoming' ? (
                    <button
                      onClick={() => handleContestRegister(c.id)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${c.registered
                        ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                        : 'btn-grad text-white shadow-md'
                        }`}
                    >
                      {c.registered ? (
                        <>
                          <Check size={14} />
                          <span>Registered</span>
                        </>
                      ) : (
                        <span>Register Now</span>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowLeaderboard(true)}
                      className="btn-ghost flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold"
                    >
                      <Eye size={14} />
                      <span>View Results & Leaderboard</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CODING HISTORY (SUBMISSIONS) */}
      {activeTab === 'submissions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Your Coding Submissions History</h2>
              <p className="text-xs text-slate-400">
                Detailed record of all algorithmic executions, runtimes, memory, and code solutions
              </p>
            </div>
            <span className="text-xs font-semibold text-purple-400">
              Total {submissions.length} Submissions
            </span>
          </div>

          <div className="card overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-purple-500/15 bg-purple-500/5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3.5 pl-5 pr-2">Status</th>
                    <th className="py-3.5 px-3">Problem</th>
                    <th className="py-3.5 px-3">Language</th>
                    <th className="py-3.5 px-3">Runtime</th>
                    <th className="py-3.5 px-3">Memory</th>
                    <th className="py-3.5 px-3">Date</th>
                    <th className="py-3.5 pr-5 pl-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-500/10">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-purple-500/5 transition-colors">
                      <td className="py-3.5 pl-5 pr-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${sub.status === 'Accepted'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                        >
                          {sub.status === 'Accepted' ? <Check size={11} /> : <X size={11} />}
                          <span>{sub.status}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <Link
                          to={`/coding-practice/problem/${sub.problemId}`}
                          className="font-bold text-white hover:text-purple-400 transition-colors"
                        >
                          {sub.problemTitle}
                        </Link>
                      </td>

                      <td className="py-3.5 px-3 font-mono capitalize text-purple-300">{sub.language}</td>
                      <td className="py-3.5 px-3 font-mono text-slate-300">{sub.runtime}</td>
                      <td className="py-3.5 px-3 font-mono text-slate-300">{sub.memory}</td>
                      <td className="py-3.5 px-3 text-slate-400">
                        {new Date(sub.timestamp).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-3.5 pr-5 pl-2 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedSubmission(sub)}
                            className="btn-ghost flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                            title="View submitted source code"
                          >
                            <Eye size={12} />
                            <span>Code</span>
                          </button>
                          <Link
                            to={`/coding-practice/problem/${sub.problemId}`}
                            className="btn-grad flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            <RotateCcw size={12} />
                            <span>Retry</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW SUBMITTED CODE */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-2xl overflow-hidden rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-500/15 pb-4">
              <div>
                <h3 className="text-base font-bold text-white">{selectedSubmission.problemTitle}</h3>
                <p className="text-xs text-slate-400">
                  {selectedSubmission.language.toUpperCase()} • {selectedSubmission.status} • Runtime:{' '}
                  {selectedSubmission.runtime} • Memory: {selectedSubmission.memory}
                </p>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4">
              <pre className="max-h-96 overflow-y-auto rounded-2xl bg-black/50 p-4 text-xs font-mono text-purple-200 border border-purple-500/15">
                <code>{selectedSubmission.code}</code>
              </pre>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Submitted on {new Date(selectedSubmission.timestamp).toLocaleString()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedSubmission(null)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Close
                </button>
                <Link
                  to={`/coding-practice/problem/${selectedSubmission.problemId}`}
                  className="btn-grad rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  Open in Workspace
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONTEST LEADERBOARD */}
      {showLeaderboard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-2xl overflow-hidden rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-500/15 pb-4">
              <div className="flex items-center gap-2">
                <Trophy size={20} className="text-amber-400" />
                <div>
                  <h3 className="text-base font-bold text-white">Weekly Contest Leaderboard</h3>
                  <p className="text-xs text-slate-400">Real-time standings across participants worldwide</p>
                </div>
              </div>
              <button
                onClick={() => setShowLeaderboard(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-purple-500/15 bg-purple-500/5 text-[10px] font-bold uppercase text-slate-400">
                    <th className="py-2.5 px-3">Rank</th>
                    <th className="py-2.5 px-3">Candidate</th>
                    <th className="py-2.5 px-3 text-center">Score</th>
                    <th className="py-2.5 px-3 text-center">Country</th>
                    <th className="py-2.5 px-3 text-right">Finish Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-500/10">
                  {leaderboard.map((item) => (
                    <tr
                      key={item.rank}
                      className={
                        item.isCurrentUser
                          ? 'bg-purple-500/15 font-bold text-purple-300'
                          : 'hover:bg-purple-500/5 text-slate-300'
                      }
                    >
                      <td className="py-2.5 px-3 font-mono font-bold">
                        {item.rank <= 3 ? (
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-black ${item.rank === 1
                              ? 'bg-amber-400 text-black'
                              : item.rank === 2
                                ? 'bg-slate-300 text-black'
                                : 'bg-amber-700 text-white'
                              }`}
                          >
                            #{item.rank}
                          </span>
                        ) : (
                          <span>#{item.rank}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-white">
                        {item.user}
                        {item.isCurrentUser && (
                          <span className="ml-2 rounded bg-purple-500/30 px-1.5 py-0.5 text-[9px] font-bold text-purple-200">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-purple-400">
                        {item.score}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono">{item.country}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-400">{item.finishTime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 text-right">
              <button
                onClick={() => setShowLeaderboard(false)}
                className="btn-grad rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DAILY CHALLENGE HISTORY */}
      {showDailyHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-lg overflow-hidden rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-500/15 pb-4">
              <div className="flex items-center gap-2">
                <Flame size={20} className="text-orange-500" />
                <div>
                  <h3 className="text-base font-bold text-white">Daily Coding Streak History</h3>
                  <p className="text-xs text-slate-400">Current consecutive streak: {stats.currentStreak} days</p>
                </div>
              </div>
              <button
                onClick={() => setShowDailyHistory(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-2 max-h-80 overflow-y-auto">
              {submissions.filter((s) => s.status === 'Accepted').length === 0 ? (
                <div className="rounded-xl border border-purple-500/15 bg-purple-500/5 p-4 text-center text-xs text-slate-400">
                  No accepted submissions recorded yet. Solve a challenge to start your streak!
                </div>
              ) : (
                submissions
                  .filter((s) => s.status === 'Accepted')
                  .slice(0, 7)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl bg-purple-500/5 border border-purple-500/10 p-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{item.problemTitle}</p>
                        <p className="text-[10px] text-slate-400">
                          {new Date(item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-300">
                          {item.difficulty}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                          <Check size={12} />
                          <span>{item.status}</span>
                        </span>
                      </div>
                    </div>
                  ))
              )}
            </div>

            <div className="mt-5 text-right">
              <button
                onClick={() => setShowDailyHistory(false)}
                className="btn-grad rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
