import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import {
  TrendingUp,
  Video,
  Code2,
  Mic,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Download,
  Calendar,
  Building2,
  Target,
  Check,
} from 'lucide-react'
import { jsPDF } from 'jspdf'
import { api } from '../data/api.js'
import ModalPortal from '../components/ModalPortal.jsx'

const metricOptions = [
  { id: 'overall', label: 'Overall Readiness', color: '#8b5cf6' },
  { id: 'technical', label: 'Technical Mastery', color: '#6366f1' },
  { id: 'communication', label: 'Communication', color: '#10b981' },
  { id: 'problemSolving', label: 'Problem Solving', color: '#f59e0b' },
]

function ChartTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div
        className="rounded-2xl border p-3 shadow-2xl backdrop-blur-xl text-xs"
        style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
      >
        <p className="font-bold text-white mb-1.5">{label}</p>
        <div className="space-y-1">
          {payload.map((p) => (
            <div key={p.dataKey} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="capitalize">{p.name}:</span>
              </span>
              <span className="font-mono font-bold text-white">{p.value}%</span>
            </div>
          ))}
        </div>
      </div>
    )
  }
  return null
}

export default function Performance() {
  const [perfData, setPerfData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [timeframe, setTimeframe] = useState('3m')
  const [metricKey, setMetricKey] = useState('overall')
  const [companyFilter, setCompanyFilter] = useState('all')
  const [sessionFilter, setSessionFilter] = useState('all')
  const [visibleSessionsCount, setVisibleSessionsCount] = useState(5)
  const [downloadToast, setDownloadToast] = useState(false)
  const [activeSessionDetail, setActiveSessionDetail] = useState(null)

  useEffect(() => {
    api
      .getPerformance()
      .then((res) => setPerfData(res))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const historicalTrends = perfData?.historicalTrends || {}
  const competencies = perfData?.competencies || []
  const speechMetrics = perfData?.speechMetrics || []
  const companyBenchmarks = perfData?.companyBenchmarks || []
  const recentSessions = perfData?.recentSessions || []
  const kpis = perfData?.kpis || {}

  const activeChartData = useMemo(
    () => historicalTrends[timeframe] || historicalTrends['3m'] || [],
    [historicalTrends, timeframe]
  )
  const activeMetricOption = useMemo(
    () => metricOptions.find((m) => m.id === metricKey) || metricOptions[0],
    [metricKey]
  )

  const filteredCompanies = useMemo(() => {
    if (companyFilter === 'ready') return companyBenchmarks.filter((c) => c.readiness >= c.hiringBar)
    if (companyFilter === 'focus') return companyBenchmarks.filter((c) => c.readiness < c.hiringBar)
    return companyBenchmarks
  }, [companyBenchmarks, companyFilter])

  const filteredSessions = useMemo(() => {
    if (sessionFilter === 'technical') return recentSessions.filter((s) => s.type.toLowerCase().includes('technical'))
    if (sessionFilter === 'system') return recentSessions.filter((s) => s.type.toLowerCase().includes('system'))
    if (sessionFilter === 'behavioral') return recentSessions.filter((s) => s.type.toLowerCase().includes('behavioral'))
    return recentSessions
  }, [recentSessions, sessionFilter])

  const handleDownload = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' })
    const pageW = doc.internal.pageSize.getWidth()
    const margin = 40
    const contentW = pageW - margin * 2
    const nowStr = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    const reportId = `IVX-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(Date.now()).slice(-4)}`

    // ---- Top Branded Receipt Header Band ----
    doc.setFillColor(46, 16, 101) // deep Intervexa indigo-purple
    doc.rect(0, 0, pageW, 108, 'F')
    doc.setFillColor(124, 58, 237)
    doc.rect(0, 104, pageW, 4, 'F')

    // Company Logo Mark + Name
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(margin, 28, 36, 36, 8, 8, 'F')
    doc.setTextColor(88, 28, 135)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.text('I', margin + 15, 53)

    doc.setTextColor(255, 255, 255)
    doc.setFontSize(22)
    doc.text('INTERVEXA AI', margin + 48, 46)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    doc.setTextColor(216, 180, 254)
    doc.text('AI Mock Interview & Technical Readiness Scorecard', margin + 48, 62)

    // Receipt metadata (right side)
    doc.setTextColor(241, 245, 249)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text(`REPORT ID: ${reportId}`, pageW - margin, 42, { align: 'right' })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(226, 232, 240)
    doc.text(`Generated: ${nowStr}`, pageW - margin, 56, { align: 'right' })
    doc.text(`Candidate: ${perfData?.candidateName || 'Candidate'}`, pageW - margin, 70, { align: 'right' })
    if (perfData?.candidateEmail) {
      doc.text(perfData.candidateEmail, pageW - margin, 83, { align: 'right' })
    }

    let y = 132

    // ---- Executive KPI Receipt Strip ----
    doc.setTextColor(30, 41, 59)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('EXECUTIVE PERFORMANCE SUMMARY', margin, y)
    y += 12

    const kpiBoxes = [
      { label: 'READINESS', val: `${kpis.readiness ?? 0}%`, sub: 'Company Avg' },
      { label: 'MOCK AVG', val: `${kpis.mockAverage ?? 0}%`, sub: `Best: ${kpis.personalBest ?? 0}%` },
      { label: 'TOTAL MOCKS', val: `${kpis.completedMocks ?? 0}/${kpis.totalMocks ?? 0}`, sub: 'Completed/All' },
      { label: 'CODING DSA', val: `${kpis.solvedCount ?? 0}/${kpis.totalProblems ?? 0}`, sub: `${kpis.dsaAcceptance || '0.0%'} Acc` },
    ]
    const boxGap = 10
    const boxW = (contentW - boxGap * 3) / 4
    kpiBoxes.forEach((b, i) => {
      const bx = margin + i * (boxW + boxGap)
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(226, 232, 240)
      doc.roundedRect(bx, y, boxW, 62, 6, 6, 'FD')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text(b.label, bx + boxW / 2, y + 17, { align: 'center' })
      doc.setFontSize(18)
      doc.setTextColor(76, 29, 149)
      doc.text(b.val, bx + boxW / 2, y + 39, { align: 'center' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7.5)
      doc.setTextColor(71, 85, 105)
      doc.text(b.sub, bx + boxW / 2, y + 53, { align: 'center' })
    })
    y += 88

    // ---- Competency Pillars Breakdown Table ----
    doc.setTextColor(30, 41, 59)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('CORE COMPETENCY BREAKDOWN', margin, y)
    y += 10
    doc.setDrawColor(203, 213, 225)
    doc.line(margin, y, pageW - margin, y)
    y += 14

    competencies.forEach((c) => {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(30, 41, 59)
      doc.text(c.pillar, margin, y)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(100, 116, 139)
      doc.text(`${c.level}  (Target: ${c.benchmark}%)`, margin + 170, y)

      // Progress bar
      const barX = margin + 305
      const barW = contentW - 355
      doc.setFillColor(226, 232, 240)
      doc.roundedRect(barX, y - 7, barW, 8, 4, 4, 'F')
      doc.setFillColor(124, 58, 237)
      doc.roundedRect(barX, y - 7, Math.max(2, (barW * Math.min(100, c.score)) / 100), 8, 4, 4, 'F')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(15, 23, 42)
      doc.text(`${c.score}%`, pageW - margin, y, { align: 'right' })
      y += 22
    })

    y += 8
    // ---- Interview Session Ledger (Receipt Style) ----
    doc.setTextColor(30, 41, 59)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('INTERVIEW SESSION LEDGER', margin, y)
    y += 10
    doc.setFillColor(241, 245, 249)
    doc.rect(margin, y, contentW, 22, 'F')
    doc.setFontSize(8)
    doc.setTextColor(71, 85, 105)
    doc.text('SESSION / COMPANY', margin + 8, y + 14)
    doc.text('DATE', margin + 265, y + 14)
    doc.text('STATUS', margin + 355, y + 14)
    doc.text('SCORE', pageW - margin - 8, y + 14, { align: 'right' })
    y += 22

    if (recentSessions.length === 0) {
      doc.setFont('helvetica', 'italic')
      doc.setFontSize(9)
      doc.setTextColor(100, 116, 139)
      doc.text('No interview sessions recorded yet.', margin + 8, y + 18)
      y += 30
    } else {
      recentSessions.slice(0, 12).forEach((s, idx) => {
        if (y > 740) {
          doc.addPage()
          y = 48
        }
        if (idx % 2 === 1) {
          doc.setFillColor(248, 250, 252)
          doc.rect(margin, y, contentW, 22, 'F')
        }
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8.5)
        doc.setTextColor(30, 41, 59)
        const title = String(s.title || '').length > 42 ? String(s.title).slice(0, 39) + '...' : String(s.title || '')
        doc.text(title, margin + 8, y + 14)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(71, 85, 105)
        doc.text(String(s.date || ''), margin + 265, y + 14)
        doc.setTextColor(s.status === 'Passed' ? 5 : 180, s.status === 'Passed' ? 150 : 83, s.status === 'Passed' ? 105 : 9)
        doc.text(String(s.status || ''), margin + 355, y + 14)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(15, 23, 42)
        doc.text(s.status === 'In Progress' ? '—' : `${s.score}%`, pageW - margin - 8, y + 14, { align: 'right' })
        doc.setDrawColor(241, 245, 249)
        doc.line(margin, y + 22, pageW - margin, y + 22)
        y += 22
      })
    }

    // ---- Footer Disclaimer ----
    const footerY = doc.internal.pageSize.getHeight() - 36
    doc.setDrawColor(203, 213, 225)
    doc.line(margin, footerY - 12, pageW - margin, footerY - 12)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text(
      'Generated by Intervexa AI • Readiness scores reflect recorded practice evidence only, not actual hiring probability.',
      pageW / 2,
      footerY,
      { align: 'center' }
    )
    doc.text(`Official Diagnostic Copy • ${reportId}`, pageW / 2, footerY + 12, { align: 'center' })

    doc.save(`intervexa-performance-report-${new Date().toISOString().slice(0, 10)}.pdf`)
    setDownloadToast(true)
    setTimeout(() => setDownloadToast(false), 2500)
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {downloadToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xl animate-fade-in">
          <Check size={16} />
          <span>Candidate Diagnostic Report downloaded!</span>
        </div>
      )}

      {/* 1. Header Banner & Global Timeframe Selector */}
      <div className="card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-purple-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-600">
              <Sparkles size={13} />
              <span>AI Diagnostic Intelligence & Candidate Insights</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl text-white">
              Performance Analytics & Readiness
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-300">
              Track your hiring readiness trajectory across AI mock interviews, algorithmic problem accuracy,
              speech delivery, and target company benchmark comparisons.
            </p>
          </div>

          {/* Timeframe & Action Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Timeframe pills */}
            <div
              className="flex items-center rounded-xl border p-1"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)' }}
            >
              {[
                { id: '30d', label: '30D' },
                { id: '3m', label: '3M' },
                { id: '6m', label: '6M' },
                { id: 'all', label: 'All' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTimeframe(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                    timeframe === t.id
                      ? 'btn-grad text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Download PDF Report */}
            <button
              onClick={handleDownload}
              className="btn-ghost flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Download size={14} />
              <span>Export Report</span>
            </button>

            {/* Start Mock Link */}
            <Link
              to="/mock-interview"
              className="btn-grad flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md"
            >
              <Video size={14} />
              <span>Start Diagnostic Mock</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Top 4 Executive KPI Scorecards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Overall Readiness Gauge */}
        <div className="card card-hover flex items-center justify-between rounded-3xl p-5">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Interview Readiness
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-black text-white">{kpis.readiness ?? 0}%</span>
              <span className={`flex items-center text-xs font-bold ${(kpis.readinessDelta ?? 0) >= 0 ? 'text-emerald-500' : 'text-amber-500'}`}>
                <TrendingUp size={13} className="mr-0.5" /> {(kpis.readinessDelta ?? 0) >= 0 ? '+' : ''}{kpis.readinessDelta ?? 0}%
              </span>
            </div>
            <span className="mt-1 block text-[11px] text-purple-600 font-semibold">
              From {kpis.completedMocks ?? 0} completed mocks
            </span>
          </div>
          <div className="relative h-14 w-14 shrink-0">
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
                strokeDasharray={`${Math.min(100, kpis.readiness ?? 0)}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-white">
              {kpis.readiness ?? 0}%
            </span>
          </div>
        </div>

        {/* Mock Interview Average */}
        <div className="card card-hover rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Mock Average Score
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-500/15 text-purple-600">
              <Video size={14} />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-3xl font-black text-white">{kpis.mockAverage ?? 0}%</div>
            <p className="mt-1 text-[11px] text-slate-400">
              Personal Best: <strong className="text-emerald-500">{kpis.personalBest ?? 0}%</strong> ({kpis.totalMocks ?? 0} total mocks)
            </p>
          </div>
        </div>

        {/* Coding Problem Accuracy */}
        <div className="card card-hover rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              DSA Acceptance Rate
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
              <Code2 size={14} />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-3xl font-black text-white">{kpis.dsaAcceptance || '0.0%'}</div>
            <p className="mt-1 text-[11px] text-slate-400">
              <strong className="text-white">{kpis.solvedCount ?? 0}</strong> of {kpis.totalProblems ?? 0} Problems Solved
            </p>
          </div>
        </div>

        {/* Communication & Fluency */}
        <div className="card card-hover rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Communication Index
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
              <Mic size={14} />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-3xl font-black text-white">{kpis.communicationIndex ?? 0}%</div>
            <p className="mt-1 text-[11px] text-slate-400">
              Based on <strong className="text-white">{kpis.completedMocks ?? 0}</strong> evaluated sessions
            </p>
          </div>
        </div>
      </div>

      {/* 3. Performance Trajectory Area Chart */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <h2 className="text-base font-bold text-white">Readiness Score Trajectory</h2>
            <p className="text-xs text-slate-400">
              Candidate growth curve across simulated technical interviews and problem evaluations
            </p>
          </div>

          {/* Metric Selector Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            {metricOptions.map((m) => (
              <button
                key={m.id}
                onClick={() => setMetricKey(m.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  metricKey === m.id
                    ? 'btn-grad text-white shadow-md'
                    : 'btn-ghost text-slate-400 hover:text-white'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: m.color }} />
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recharts Area Chart */}
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="perfGradient-overall" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
                  <stop offset="90%" stopColor="#8b5cf6" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="perfGradient-technical" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.45} />
                  <stop offset="90%" stopColor="#6366f1" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="perfGradient-communication" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                  <stop offset="90%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="perfGradient-problemSolving" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.45} />
                  <stop offset="90%" stopColor="#f59e0b" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(139, 92, 246, 0.12)" vertical={false} />
              <XAxis dataKey="period" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[40, 100]} ticks={[40, 60, 80, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey={metricKey}
                name={activeMetricOption.label}
                stroke={activeMetricOption.color}
                strokeWidth={3}
                fill={`url(#perfGradient-${metricKey})`}
                dot={{ r: 4, fill: activeMetricOption.color, stroke: '#ffffff', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: activeMetricOption.color, stroke: '#ffffff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Benchmark Reference Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-purple-500/15 pt-3 text-xs text-slate-400">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activeMetricOption.color }} />
              <span>Current Score ({activeMetricOption.label})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-emerald-500" />
              <span>Target FAANG Onsite Bar (85%)</span>
            </div>
          </div>
          <span className="font-semibold text-purple-600">
            Target bar: 75% • Current avg: {kpis.readiness ?? 0}%
          </span>
        </div>
      </div>

      {/* 4. Multi-Pillar Competencies & Speech Diagnostics Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: 6 Core Competency Pillars */}
        <div className="card rounded-3xl p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Core Evaluation Pillars</h2>
              <p className="text-xs text-slate-400">Assessment breakdown across technical, architectural, and behavioral axes</p>
            </div>
            <span className="text-xs font-semibold text-purple-600">6 Pillars</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
            {competencies.map((c) => (
              <div
                key={c.pillar}
                className="card rounded-2xl p-4 transition-all hover:border-purple-500/40 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white">{c.pillar}</h3>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      c.level === 'Master' || c.level === 'Advanced'
                        ? 'bg-purple-500/15 text-purple-600'
                        : c.level === 'Proficient'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {c.level}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between text-xs">
                  <span className="font-mono text-xl font-bold text-white">{c.score}%</span>
                  <span className="text-[10px] text-slate-400">Hiring Bar: {c.benchmark}%</span>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-purple-500/10">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${c.score}%`,
                      backgroundColor: c.color,
                    }}
                  />
                </div>

                <p className="mt-2 text-[11px] text-slate-400 line-clamp-2">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: AI Behavioral & Speech Delivery Analysis */}
        <div className="card flex flex-col justify-between rounded-3xl p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/15 text-purple-600">
                <Mic size={16} />
              </span>
              <div>
                <h2 className="text-base font-bold text-white">Speech & Behavioral Analysis</h2>
                <p className="text-xs text-slate-400">Verbal delivery metrics during mock interviews</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {speechMetrics.map((sm) => (
                <div
                  key={sm.label}
                  className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-3.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{sm.label}</p>
                    <p className="text-[10px] text-slate-400">Target: {sm.target}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-white block text-sm">{sm.value}</span>
                    <span className="text-[10px] font-semibold text-emerald-500">{sm.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-center gap-3">
            <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
            <p className="text-xs text-slate-300">
              <strong>STAR Method Mastery:</strong> Your structured answers show clear Situation, Task, Action, and measurable Results.
            </p>
          </div>
        </div>
      </div>

      {/* 5. Target Company Match & Benchmarks */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-purple-600" />
            <div>
              <h2 className="text-base font-bold text-white">Target Company Hiring Readiness Match</h2>
              <p className="text-xs text-slate-400">
                Benchmarking your skills against real interview rubrics at premier tech firms
              </p>
            </div>
          </div>

          {/* Company filter buttons */}
          <div
            className="flex flex-wrap items-center gap-1 rounded-xl border p-1 w-full sm:w-auto"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)' }}
          >
            {[
              { id: 'all', label: 'All Companies' },
              { id: 'ready', label: 'Offer Bar Cleared' },
              { id: 'focus', label: 'Focus Areas' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setCompanyFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all ${
                  companyFilter === f.id
                    ? 'btn-grad keep-white text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                style={companyFilter === f.id ? { color: '#ffffff' } : {}}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCompanies.map((cb) => {
            const isReady = cb.readiness >= cb.hiringBar
            return (
              <div
                key={cb.company}
                className="card card-hover rounded-2xl p-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{cb.company}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isReady
                          ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-500'
                          : 'border border-amber-500/30 bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {cb.status}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between text-xs pt-1">
                    <span className="text-slate-400">Candidate Match</span>
                    <span className="font-mono font-bold text-white text-base">{cb.readiness}%</span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-purple-500/10">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${cb.readiness}%`,
                        backgroundColor: isReady ? '#10b981' : '#f59e0b',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>Bar Threshold: {cb.hiringBar}%</span>
                    <span className={isReady ? 'text-emerald-500 font-semibold' : 'text-amber-500 font-semibold'}>
                      {isReady ? `+${cb.readiness - cb.hiringBar}% above bar` : `${cb.hiringBar - cb.readiness}% gap`}
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-t border-purple-500/10 pt-3">
                  <Link
                    to="/mock-interview"
                    className="flex items-center justify-between text-xs font-semibold text-purple-600 hover:underline"
                  >
                    <span>Practice {cb.company} Simulation</span>
                    <ChevronRight size={13} />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 6. AI Diagnostic Action Plan & Next Steps */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 mb-5">
          <Sparkles size={18} className="text-purple-600" />
          <div>
            <h2 className="text-base font-bold text-white">AI Diagnostic Feedback & Action Plan</h2>
            <p className="text-xs text-slate-400">Personalized recommendations generated by Intervexa AI to maximize your offer rate</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Strength */}
          <div className="card card-hover rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500">
                <CheckCircle2 size={14} />
                <span>Verified Strength</span>
              </span>
              <h4 className="text-sm font-bold text-white">Algorithmic Complexity & Big-O</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Consistently states and validates runtime complexity before coding. Great habit that FAANG interviewers score highly.
              </p>
            </div>
            <span className="mt-3 block text-[10px] text-slate-400">Score: 89% in 8 sessions</span>
          </div>

          {/* High Priority Focus */}
          <div className="card card-hover rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-500">
                <AlertCircle size={14} />
                <span>Recommended Focus</span>
              </span>
              <h4 className="text-sm font-bold text-white">Dynamic Programming (2D Grids)</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Spend 2-3 sessions practicing bottom-up memoization on Coin Change and Unique Paths to boost Medium DP confidence.
              </p>
            </div>
            <Link
              to="/coding-practice"
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:underline"
            >
              <span>Practice DP Questions</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* Architecture Refinement */}
          <div className="card card-hover rounded-2xl border border-purple-500/25 bg-purple-500/5 p-4 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-600">
                <Target size={14} />
                <span>System Design Refinement</span>
              </span>
              <h4 className="text-sm font-bold text-white">Proactive Caching & Partitioning</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                In high-throughput rounds, mention database read-replicas and distributed cache eviction policies earlier in the conversation.
              </p>
            </div>
            <Link
              to="/mock-interview"
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:underline"
            >
              <span>Launch System Design Mock</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* 7. Recent Sessions Diagnostic Log */}
      <div className="card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-purple-600" />
            <div>
              <h2 className="text-base font-bold text-white">Recent Mock Interview Sessions Log</h2>
              <p className="text-xs text-slate-400">Detailed scores and qualitative evaluator feedback</p>
            </div>
          </div>

          {/* Category tabs */}
          <div
            className="flex flex-wrap items-center gap-1 rounded-xl border p-1 w-full sm:w-auto"
            style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)' }}
          >
            {[
              { id: 'all', label: 'All' },
              { id: 'technical', label: 'Technical' },
              { id: 'system', label: 'System Design' },
              { id: 'behavioral', label: 'Behavioral' },
            ].map((sf) => (
              <button
                key={sf.id}
                onClick={() => setSessionFilter(sf.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all ${
                  sessionFilter === sf.id
                    ? 'btn-grad keep-white text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
                style={sessionFilter === sf.id ? { color: '#ffffff' } : {}}
              >
                {sf.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredSessions.slice(0, visibleSessionsCount).map((session) => (
            <div
              key={session.id}
              className="flex flex-col gap-3 rounded-2xl border border-purple-500/15 bg-purple-500/5 p-4 sm:flex-row sm:items-center sm:justify-between transition-all hover:bg-purple-500/10"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">{session.title}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      session.status === 'Passed'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {session.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{session.type} • {session.duration} • {session.date}</p>
                <p className="text-xs text-slate-300 italic pt-0.5">"{session.feedback}"</p>
              </div>

              <div className="flex items-center gap-3 sm:text-right shrink-0">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Session Score</span>
                  <span className="font-mono text-xl font-bold text-white">{session.score}%</span>
                </div>
                <button
                  onClick={() => setActiveSessionDetail(session)}
                  className="btn-grad rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
                >
                  Review
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredSessions.length > 5 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {visibleSessionsCount < filteredSessions.length && (
              <button
                type="button"
                onClick={() => setVisibleSessionsCount((c) => Math.min(c + 5, filteredSessions.length))}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold"
              >
                <span>Show More (+{Math.min(5, filteredSessions.length - visibleSessionsCount)})</span>
                <ChevronRight size={14} />
              </button>
            )}
            {visibleSessionsCount > 5 && (
              <button
                type="button"
                onClick={() => setVisibleSessionsCount(5)}
                className="rounded-xl border border-purple-500/20 px-4 py-2 text-xs font-semibold text-slate-400 hover:text-purple-400"
              >
                Show Less
              </button>
            )}
          </div>
        )}
      </div>

      {/* Session Detail Modal (Portaled for 100% full-screen blur!) */}
      {activeSessionDetail && (
        <ModalPortal>
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
          <div
            className="w-full max-w-lg rounded-3xl border p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-bold text-purple-600">
                  {activeSessionDetail.type}
                </span>
                <h3 className="mt-1 text-lg font-bold text-white">{activeSessionDetail.title}</h3>
                <p className="text-xs text-slate-400">{activeSessionDetail.date} • {activeSessionDetail.duration}</p>
              </div>
              <button
                onClick={() => setActiveSessionDetail(null)}
                className="rounded-xl border p-1.5 text-slate-400 hover:text-white"
                style={{ borderColor: 'var(--input-border)' }}
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-400">Diagnostic Score</span>
                <span className="font-mono text-2xl font-black text-white">{activeSessionDetail.score}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-purple-500/10">
                <div
                  className="h-full rounded-full bg-purple-500"
                  style={{ width: `${activeSessionDetail.score}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <h5 className="font-bold text-white">Evaluator Qualitative Assessment</h5>
              <p className="text-slate-300 leading-relaxed rounded-xl p-3 bg-purple-500/5 border border-purple-500/15">
                "{activeSessionDetail.feedback}"
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveSessionDetail(null)}
                className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
              <Link
                to="/mock-interview"
                onClick={() => setActiveSessionDetail(null)}
                className="btn-grad rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md flex items-center gap-1.5"
              >
                <Video size={14} />
                <span>Retake Similar Mock</span>
              </Link>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  )
}
