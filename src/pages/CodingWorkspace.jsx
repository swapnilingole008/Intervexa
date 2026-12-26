import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import Editor from '@monaco-editor/react'
import {
  Play,
  Send,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  CheckCircle2,
  XCircle,
  Clock,
  Cpu,
  BookOpen,
  FileCode,
  History,
  Check,
  ChevronDown,
  Layers,
  Copy,
  Lightbulb,
  Bug,
  Zap,
  BarChart3,
  GitCompare,
  Compass,
  X,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { api } from '../data/api.js'
import CopilotMarkdown from '../components/CopilotMarkdown.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function CodingWorkspace() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const problemId = parseInt(id || '1', 10)

  const [problem, setProblem] = useState(null)
  const [language, setLanguage] = useState('javascript')
  const [code, setCode] = useState('')
  const savedCodeRef = useRef({})
  const [aiActions, setAiActions] = useState([])
  const [activeLeftTab, setActiveLeftTab] = useState('description')
  const [activeBottomTab, setActiveBottomTab] = useState('testcases')
  const [bottomPanelHeight, setBottomPanelHeight] = useState(220)
  const [isDraggingPanel, setIsDraggingPanel] = useState(false)
  const dragStartRef = useRef({ y: 0, h: 220 })
  const [activeTestCaseIdx, setActiveTestCaseIdx] = useState(0)

  useEffect(() => {
    if (!isDraggingPanel) return
    const onMove = (e) => {
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      const delta = dragStartRef.current.y - clientY
      const maxH = Math.max(260, window.innerHeight - 180)
      const next = Math.max(46, Math.min(maxH, dragStartRef.current.h + delta))
      setBottomPanelHeight(next)
    }
    const onUp = () => setIsDraggingPanel(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('touchmove', onMove)
    window.addEventListener('touchend', onUp)
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'row-resize'
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onUp)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
  }, [isDraggingPanel])

  const startPanelResize = (e) => {
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    dragStartRef.current = { y: clientY, h: bottomPanelHeight }
    setIsDraggingPanel(true)
  }
  const [customTestCaseInput, setCustomTestCaseInput] = useState('')
  const [useCustomInput, setUseCustomInput] = useState(false)
  const [mobileView, setMobileView] = useState('problem')

  const [isRunning, setIsRunning] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [runResult, setRunResult] = useState(null)
  const [submissionResult, setSubmissionResult] = useState(null)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [expandedSubId, setExpandedSubId] = useState(null)
  const [copiedSubId, setCopiedSubId] = useState(null)

  const [aiOpen, setAiOpen] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiHintLevel, setAiHintLevel] = useState(1)
  const [aiChat, setAiChat] = useState([
    {
      from: 'ai',
      text: `👋 Hi ${user?.first || 'Candidate'}! I'm your Intervexa AI Coding Copilot. Need a progressive hint, code review, or complexity analysis? Choose an action below or ask me anything!`,
    },
  ])
  const [aiPrompt, setAiPrompt] = useState('')
  const aiChatContainerRef = useRef(null)
  const saveTimerRef = useRef(null)

  useEffect(() => {
    api.getCodingAiActions().then((acts) => setAiActions(acts || [])).catch(() => {})
  }, [])

  useEffect(() => {
    api
      .getCodingProblemById(problemId)
      .then((p) => {
        if (!p) {
          nav('/coding-practice')
          return
        }
        setProblem(p)
        setIsBookmarked(p.bookmarked)
        savedCodeRef.current = { ...(p.savedCode || {}) }
        setCode(p.savedCode?.[language] || p.starterCode?.[language] || '')
        setRunResult(null)
        setSubmissionResult(null)
        setAiHintLevel(1)
      })
      .catch(() => nav('/coding-practice'))
  }, [problemId, nav])

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang)
    if (problem) {
      setCode(savedCodeRef.current?.[newLang] || problem.starterCode?.[newLang] || '')
    }
  }

  const handleCodeChange = (val) => {
    const next = val || ''
    setCode(next)
    if (problem) {
      savedCodeRef.current = { ...savedCodeRef.current, [language]: next }
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => {
        api.saveProblemCode(problem.id, language, next).catch(() => {})
      }, 600)
    }
  }

  const handleResetCode = async () => {
    if (problem && window.confirm('Reset code to starter template?')) {
      const template = problem.starterCode?.[language] || ''
      setCode(template)
      await api.saveProblemCode(problem.id, language, template).catch(() => {})
    }
  }

  const handleToggleBookmark = async () => {
    if (problem) {
      try {
        const res = await api.toggleProblemBookmark(problem.id)
        setIsBookmarked(res.bookmarked)
      } catch {
        // ignore
      }
    }
  }

  const handleRunCode = async () => {
    if (!problem) return
    setIsRunning(true)
    setActiveBottomTab('result')
    setRunResult(null)

    try {
      const trimmedCustom = customTestCaseInput.trim()
      const res = await api.runCode({
        problemId: problem.id,
        language,
        code,
        customInput: trimmedCustom ? trimmedCustom : null,
      })
      setRunResult(res)
    } catch (e) {
      setRunResult({
        status: 'Runtime Error',
        error: e.message || 'Execution failed',
        passed: false,
      })
    } finally {
      setIsRunning(false)
    }
  }

  const handleSubmitCode = async () => {
    if (!problem) return
    setIsSubmitting(true)
    setActiveBottomTab('result')
    setSubmissionResult(null)

    try {
      const res = await api.submitCode({
        problemId: problem.id,
        language,
        code,
      })
      setSubmissionResult(res)
      // Immediately prepend the newly submitted attempt (with code!) into the Submissions tab
      if (res?.id) {
        setProblem((prev) =>
          prev
            ? { ...prev, submissions: [res, ...(prev.submissions || []).filter((s) => s.id !== res.id)] }
            : prev
        )
      }
      const updated = await api.getCodingProblemById(problem.id)
      if (updated) setProblem(updated)
    } catch (e) {
      setSubmissionResult({
        status: 'Error',
        error: e.message || 'Submission failed',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAiAction = async (actionId, customText) => {
    if (!problem) return
    setAiLoading(true)
    if (!aiOpen) setAiOpen(true)

    const userText = customText || aiActions.find((a) => a.id === actionId)?.label || actionId
    setAiChat((prev) => [...prev, { from: 'user', text: userText }])

    try {
      const resp = await api.askCodingAssistant({
        action: actionId,
        problemId: problem.id,
        language,
        userCode: code,
        customPrompt: customText,
        currentHintLevel: aiHintLevel,
      })

      if (actionId === 'hint' && resp.hintLevel) {
        setAiHintLevel(resp.hintLevel)
      }

      setAiChat((prev) => [...prev, { from: 'ai', text: resp.text }])
    } catch {
      setAiChat((prev) => [
        ...prev,
        { from: 'ai', text: 'Sorry, I encountered an issue analyzing this code. Please try again!' },
      ])
    } finally {
      setAiLoading(false)
      setAiPrompt('')
      setTimeout(() => {
        if (aiChatContainerRef.current) {
          aiChatContainerRef.current.scrollTop = aiChatContainerRef.current.scrollHeight
        }
      }, 50)
    }
  }

  if (!problem) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div
      className="flex h-screen w-screen max-w-full flex-col overflow-hidden"
      style={{
        background: 'var(--layout-radial, #0c0915)',
        color: 'var(--text-main, #f8fafc)',
      }}
    >
      {/* Top Workspace Bar */}
      <header
        className="flex h-12 shrink-0 items-center justify-between border-b px-3 sm:px-4 backdrop-blur-xl"
        style={{ background: 'var(--header-bg)', borderColor: 'var(--card-border)' }}
      >
        {/* Left: Back & Problem Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            to="/coding-practice"
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-400 hover:bg-purple-500/10 hover:text-purple-600 transition-colors shrink-0"
          >
            <ArrowLeft size={15} />
            <span className="hidden sm:inline">Problem List</span>
          </Link>
          <div className="h-4 w-px bg-purple-500/20 shrink-0" />
          <div className="flex items-center gap-1.5 sm:gap-2 truncate">
            <span className="text-xs font-mono font-bold text-slate-400">#{problem.id}</span>
            <span className="truncate text-xs font-bold text-white max-w-[120px] sm:max-w-[200px] md:max-w-xs">{problem.title}</span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                problem.difficulty === 'Easy'
                  ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/25'
                  : problem.difficulty === 'Medium'
                  ? 'bg-amber-500/15 text-amber-500 border border-amber-500/25'
                  : 'bg-rose-500/15 text-rose-500 border border-rose-500/25'
              }`}
            >
              {problem.difficulty}
            </span>
          </div>
        </div>

        {/* Center: Mobile View Switcher & Prev / Next */}
        <div className="flex items-center gap-2">
          {/* Mobile Tab Switcher (Visible only below md) */}
          <div
            className="flex items-center rounded-lg border p-0.5 md:hidden"
            style={{ background: 'var(--opt-bg)', borderColor: 'var(--opt-border)' }}
          >
            <button
              onClick={() => setMobileView('problem')}
              className={`rounded px-2.5 py-1 text-[11px] font-bold transition-all ${
                mobileView === 'problem' ? 'btn-grad text-white shadow-sm' : 'text-slate-400'
              }`}
            >
              Problem
            </button>
            <button
              onClick={() => setMobileView('code')}
              className={`rounded px-2.5 py-1 text-[11px] font-bold transition-all ${
                mobileView === 'code' ? 'btn-grad text-white shadow-sm' : 'text-slate-400'
              }`}
            >
              Code
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-1">
            <button
              onClick={() => nav(`/coding-practice/problem/${Math.max(1, problem.id - 1)}`)}
              disabled={problem.id <= 1}
              className="rounded p-1 text-slate-400 hover:bg-purple-500/10 hover:text-white disabled:opacity-30"
              title="Previous Problem"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => nav(`/coding-practice/problem/${problem.id + 1}`)}
              disabled={problem.id >= 12}
              className="rounded p-1 text-slate-400 hover:bg-purple-500/10 hover:text-white disabled:opacity-30"
              title="Next Problem"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Right: Actions, Language & AI Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Bookmark Button */}
          <button
            onClick={handleToggleBookmark}
            className={`rounded-lg p-1.5 text-slate-400 hover:text-amber-400 transition-colors ${
              isBookmarked ? 'text-amber-400' : ''
            }`}
            title="Bookmark Problem"
          >
            <Bookmark size={16} className={isBookmarked ? 'fill-amber-400' : ''} />
          </button>

          {/* Language Selector (Desktop md+ in top bar; Mobile gets dedicated toolbar in Code view) */}
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="hidden md:block rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none cursor-pointer"
            style={{
              background: 'var(--opt-bg)',
              borderColor: 'var(--opt-border)',
              color: 'var(--text-main)',
            }}
          >
            <option value="javascript">JavaScript (ES6)</option>
            <option value="java">Java (OpenJDK 21)</option>
            <option value="python">Python 3</option>
            <option value="cpp">C++ (G++ 17)</option>
          </select>

          {/* Reset Code */}
          <button
            onClick={handleResetCode}
            className="hidden md:block rounded-lg p-1.5 text-slate-400 hover:text-purple-600 transition-colors"
            title="Reset to Template"
          >
            <RotateCcw size={15} />
          </button>

          {/* Run Code Button */}
          <button
            onClick={handleRunCode}
            disabled={isRunning || isSubmitting}
            className="btn-ghost hidden md:flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
          >
            {isRunning ? (
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-purple-500 border-t-transparent" />
            ) : (
              <Play size={13} className="fill-current text-emerald-500" />
            )}
            <span>Run</span>
          </button>

          {/* Submit Code Button */}
          <button
            onClick={handleSubmitCode}
            disabled={isRunning || isSubmitting}
            className="btn-grad keep-white hidden md:flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-white shadow-md disabled:opacity-50"
            style={{ color: '#ffffff' }}
          >
            {isSubmitting ? (
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Send size={13} />
            )}
            <span>Submit</span>
          </button>

          {/* AI Copilot Toggle Button */}
          <button
            onClick={() => setAiOpen((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all ${
              aiOpen
                ? 'border-purple-400 bg-purple-600/20 text-purple-600'
                : 'border-purple-500/20 text-slate-400 hover:border-purple-400 hover:text-purple-600'
            }`}
            title="AI Copilot"
          >
            <Sparkles size={14} className="text-purple-500" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>
        </div>
      </header>

      {/* Mobile-Only Code Action Toolbar — visible ONLY when viewing Code tab (< md) */}
      {mobileView === 'code' && (
        <div
          className="flex md:hidden shrink-0 items-center justify-between gap-2 border-b px-3 py-2"
          style={{ background: 'var(--subbox-bg)', borderColor: 'var(--card-border)' }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="rounded-lg border px-2 py-1.5 text-[11px] font-semibold outline-none max-w-[130px]"
              style={{
                background: 'var(--opt-bg)',
                borderColor: 'var(--opt-border)',
                color: 'var(--text-main)',
              }}
            >
              <option value="javascript">JavaScript</option>
              <option value="java">Java</option>
              <option value="python">Python 3</option>
              <option value="cpp">C++ 17</option>
            </select>
            <button
              onClick={handleResetCode}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-purple-500/20 text-slate-400 hover:text-purple-500"
              title="Reset to Template"
            >
              <RotateCcw size={14} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleRunCode}
              disabled={isRunning || isSubmitting}
              className="btn-ghost flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50"
            >
              {isRunning ? (
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-purple-500 border-t-transparent" />
              ) : (
                <Play size={12} className="fill-current text-emerald-500" />
              )}
              <span>Run</span>
            </button>
            <button
              onClick={handleSubmitCode}
              disabled={isRunning || isSubmitting}
              className="btn-grad keep-white flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold text-white shadow disabled:opacity-50"
              style={{ color: '#ffffff' }}
            >
              {isSubmitting ? (
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Send size={12} />
              )}
              <span>Submit</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Split Body: Left Specs & Right IDE + Collapsible AI */}
      <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden w-full">
        {/* Left Panel: Problem Specs Tabs */}
        <div
          className={`flex flex-col border-r overflow-hidden shrink-0 ${
            mobileView === 'code' ? 'hidden' : 'w-full'
          } md:flex md:w-[45%] lg:w-[42%] max-w-full`}
          style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
        >
          {/* Left Tabs Bar */}
          <div className="flex h-10 shrink-0 items-center border-b px-2 overflow-x-auto" style={{ borderColor: 'var(--card-border)' }}>
            {[
              { id: 'description', label: 'Description', icon: BookOpen },
              { id: 'editorial', label: 'Editorial', icon: Lightbulb },
              { id: 'submissions', label: `Submissions (${problem.submissions?.length || 0})`, icon: History },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveLeftTab(id)}
                className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                  activeLeftTab === id
                    ? 'border-purple-500 text-purple-600 font-bold'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Left Tab Content */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 text-sm max-w-full break-words">
            {activeLeftTab === 'description' && (
              <div className="flex flex-col gap-5">
                {/* Title & Metadata */}
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-black text-white">{problem.title}</h1>
                    {problem.solved && (
                      <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                        <Check size={12} strokeWidth={3} />
                        Solved
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="font-semibold text-slate-300">Acceptance: {problem.acceptance}</span>
                    <span>•</span>
                    <span>Likes: {problem.likes?.toLocaleString()}</span>
                  </div>
                </div>

                {/* Formatted Description */}
                <div className="leading-relaxed whitespace-pre-line text-slate-300 text-xs sm:text-sm">
                  {problem.description}
                </div>

                {/* Examples */}
                <div className="flex flex-col gap-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Examples</div>
                  {problem.examples?.map((ex, idx) => (
                    <div
                      key={idx}
                      className="card rounded-xl p-3.5 text-xs space-y-1.5 font-mono"
                      style={{ background: 'var(--subbox-bg)', borderColor: 'var(--subbox-border)' }}
                    >
                      <div className="font-sans font-bold text-slate-400">Example {idx + 1}:</div>
                      <div>
                        <span className="font-bold text-purple-600">Input:</span>{' '}
                        <span className="text-slate-200">{ex.input}</span>
                      </div>
                      <div>
                        <span className="font-bold text-purple-600">Output:</span>{' '}
                        <span className="text-slate-200">{ex.output}</span>
                      </div>
                      {ex.explanation && (
                        <div className="text-slate-400 font-sans text-[11px] pt-1 border-t border-purple-500/10">
                          <span className="font-semibold text-slate-300">Explanation:</span> {ex.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Constraints */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Constraints</div>
                  <ul className="list-inside list-disc space-y-1 font-mono text-xs text-slate-300">
                    {problem.constraints?.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>

                {/* Topics & Companies Tags */}
                <div className="flex flex-col gap-3 border-t border-purple-500/10 pt-4">
                  <div>
                    <span className="text-xs font-bold text-slate-400 block mb-1.5">Related Topics</span>
                    <div className="flex flex-wrap gap-1.5">
                      {problem.topics?.map((t) => (
                        <span
                          key={t}
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold border"
                          style={{
                            background: 'var(--tile-bg)',
                            borderColor: 'var(--tile-border)',
                            color: 'var(--tile-text)',
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-bold text-slate-400 block mb-1.5">Company Tags</span>
                    <div className="flex flex-wrap gap-1.5">
                      {problem.companies?.map((c) => {
                        const cName = typeof c === 'object' && c !== null ? c.name : c
                        return (
                          <span
                            key={cName}
                            className="rounded-md bg-white/5 border border-purple-500/15 px-2 py-0.5 text-[11px] font-medium text-slate-300"
                          >
                            {cName}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Editorial Tab */}
            {activeLeftTab === 'editorial' && (
              <div className="flex flex-col gap-4 text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-500/15 text-amber-500">
                    <Lightbulb size={16} />
                  </span>
                  <h3 className="font-bold text-white text-base">Official Editorial</h3>
                </div>

                <div className="card rounded-xl p-4" style={{ background: 'var(--subbox-bg)' }}>
                  <div className="font-bold text-purple-600 mb-1">Intuition & Key Insight</div>
                  <p className="text-slate-300 leading-relaxed text-xs">{problem.editorial?.intuition}</p>
                </div>

                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-2">
                  Algorithmic Approaches
                </div>
                {problem.editorial?.approaches?.map((app, i) => (
                  <div key={i} className="card rounded-xl p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{app.name}</span>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="text-purple-600">Time: {app.time}</span>
                        <span>•</span>
                        <span className="text-cyan-500">Space: {app.space}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{app.description}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Submissions Tab */}
            {activeLeftTab === 'submissions' && (
              <div className="flex flex-col gap-3">
                <div className="text-xs font-bold text-slate-400">
                  Your Submission History for #{problem.id}
                </div>
                {!problem.submissions?.length ? (
                  <div className="card rounded-xl p-6 text-center text-xs text-slate-400">
                    No submissions yet. Write your code and click <strong>Submit</strong>!
                  </div>
                ) : (
                  problem.submissions.map((s) => {
                    const isAccepted = s.status === 'Accepted'
                    const isExpanded = expandedSubId === s.id
                    return (
                      <div
                        key={s.id}
                        className="card rounded-xl overflow-hidden text-xs border"
                        style={{ background: 'var(--subbox-bg)', borderColor: 'var(--card-border)' }}
                      >
                        <div className="p-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {isAccepted ? (
                              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                            ) : (
                              <XCircle size={16} className="text-rose-500 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className={`font-bold ${isAccepted ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {s.status}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {new Date(s.timestamp).toLocaleString()} • <span className="uppercase">{s.language}</span>
                                {s.totalTestCases ? ` • ${s.passedTestCases ?? 0}/${s.totalTestCases} passed` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="text-right text-[11px] font-mono text-slate-300 hidden sm:block">
                              <div>{s.runtime}</div>
                              <div className="text-slate-400 text-[10px]">{s.memory}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedSubId(isExpanded ? null : s.id)}
                              className="btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                            >
                              <FileCode size={12} />
                              <span>{isExpanded ? 'Hide Code' : 'View Code'}</span>
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div
                            className="border-t border-slate-700 overflow-hidden"
                            style={{ backgroundColor: '#0f172a' }}
                          >
                            <div
                              className="flex items-center justify-between px-3 py-1.5 border-b border-slate-700/80 text-[10px]"
                              style={{ backgroundColor: '#1e293b', color: '#e2e8f0' }}
                            >
                              <span className="font-mono font-bold uppercase tracking-wider keep-white" style={{ color: '#e2e8f0' }}>
                                Submitted {s.language} Code
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (s.code) {
                                      setLanguage(s.language || language)
                                      setCode(s.code)
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-600 px-2 py-0.5 font-semibold keep-white hover:bg-slate-700"
                                  style={{ backgroundColor: '#334155', color: '#f8fafc' }}
                                >
                                  <RotateCcw size={10} />
                                  <span>Load</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(s.code || '')
                                    setCopiedSubId(s.id)
                                    setTimeout(() => setCopiedSubId(null), 1800)
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-600 px-2 py-0.5 font-semibold keep-white hover:bg-slate-700"
                                  style={{ backgroundColor: '#334155', color: '#f8fafc' }}
                                >
                                  {copiedSubId === s.id ? <Check size={10} /> : <Copy size={10} />}
                                  <span>{copiedSubId === s.id ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </div>
                            <pre
                              className="max-h-72 overflow-auto p-3 text-[11px] font-mono leading-relaxed keep-white"
                              style={{ backgroundColor: '#0f172a', color: '#f8fafc' }}
                            >
                              <code className="keep-white" style={{ color: '#f8fafc' }}>
                                {s.code || '// No code saved for this submission'}
                              </code>
                            </pre>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Monaco Editor & Bottom Testcase Drawer */}
        <div
          className={`flex flex-1 min-h-0 min-w-0 flex-col overflow-hidden ${
            mobileView === 'problem' ? 'hidden' : 'w-full'
          } md:flex`}
        >
          {/* Editor Header Bar */}
          <div className="flex h-9 shrink-0 items-center justify-between border-b px-4 text-xs text-slate-400"
            style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
          >
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">Code Editor</span>
              <span className="text-[10px] text-slate-400">({language})</span>
            </div>
            <div className="text-[11px]">Auto-saved locally</div>
          </div>

          {/* Monaco Editor Container */}
          <div className="flex-1 min-h-0 min-w-0 w-full overflow-hidden bg-[#1e1e1e] relative">
            <Editor
              height="100%"
              width="100%"
              language={language === 'cpp' ? 'cpp' : language}
              value={code}
              onChange={handleCodeChange}
              theme="vs-dark"
              options={{
                fontSize: 13,
                fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
                lineNumbers: 'on',
                renderLineHighlight: 'all',
                suggestOnTriggerCharacters: true,
                formatOnPaste: true,
                padding: { top: 12, bottom: 12 },
                wordWrap: 'on',
              }}
            />
          </div>

          {/* Draggable Up/Down Resize Handle */}
          <div
            role="separator"
            aria-orientation="horizontal"
            onMouseDown={startPanelResize}
            onTouchStart={startPanelResize}
            onDoubleClick={() => setBottomPanelHeight((h) => (h > 300 ? 220 : Math.min(460, window.innerHeight - 200)))}
            title="Drag up or down to resize Test Cases panel (double-click to toggle)"
            className={`group flex h-2.5 shrink-0 cursor-row-resize items-center justify-center border-t transition-colors ${
              isDraggingPanel ? 'bg-purple-500/35 border-purple-500' : 'bg-slate-900/40 hover:bg-purple-500/20 border-purple-500/20'
            }`}
          >
            <span className={`h-1 w-12 rounded-full transition-colors ${
              isDraggingPanel ? 'bg-purple-400' : 'bg-slate-500/60 group-hover:bg-purple-400'
            }`} />
          </div>

          {/* Bottom Test Cases & Execution Panel (Resizable height!) */}
          <div
            className="flex shrink-0 min-w-0 flex-col overflow-hidden"
            style={{
              height: `${bottomPanelHeight}px`,
              background: 'var(--card-bg)',
            }}
          >
            {/* Bottom Tabs */}
            <div className="flex shrink-0 items-center justify-between border-b px-3" style={{ borderColor: 'var(--card-border)' }}>
              <div className="flex items-center">
                <button
                  onClick={() => {
                    setActiveBottomTab('testcases')
                    if (bottomPanelHeight < 140) setBottomPanelHeight(220)
                  }}
                  className={`border-b-2 px-3 py-2 text-xs font-semibold transition-all ${
                    activeBottomTab === 'testcases'
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  Test Cases
                </button>
                <button
                  onClick={() => {
                    setActiveBottomTab('result')
                    if (bottomPanelHeight < 140) setBottomPanelHeight(260)
                  }}
                  className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-all ${
                    activeBottomTab === 'result'
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <span>Test Result</span>
                  {(runResult || submissionResult) && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                {activeBottomTab === 'testcases' && (
                  <button
                    onClick={() => {
                      const customIdx = (problem.testCases?.length || 0)
                      if (!useCustomInput) {
                        setUseCustomInput(true)
                        setActiveTestCaseIdx(customIdx)
                      } else {
                        setUseCustomInput(false)
                        setActiveTestCaseIdx(0)
                      }
                      if (bottomPanelHeight < 220) setBottomPanelHeight(260)
                    }}
                    className={`text-[11px] font-semibold transition-colors ${
                      useCustomInput ? 'text-purple-400' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {useCustomInput ? 'Close Custom Input' : `+ Add Case ${(problem.testCases?.length || 0) + 1} (Custom)`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setBottomPanelHeight((h) => (h <= 60 ? 260 : 46))}
                  title={bottomPanelHeight <= 60 ? 'Expand Test Panel' : 'Collapse Test Panel'}
                  className="rounded-md px-1.5 py-1 text-[10px] font-bold text-slate-400 hover:bg-purple-500/15 hover:text-purple-400 transition"
                >
                  {bottomPanelHeight <= 60 ? '▲ Expand' : '▼ Collapse'}
                </button>
              </div>
            </div>

            {/* Bottom Tab Content */}
            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {activeBottomTab === 'testcases' && (() => {
                const baseCases = problem.testCases || []
                const customIdx = baseCases.length
                const hasCustom = customTestCaseInput.trim().length > 0
                const isCustomActive = useCustomInput || activeTestCaseIdx === customIdx

                return (
                  <div className="flex flex-col gap-2.5">
                    {/* Case selector pills: built-in cases + single replaceable Custom slot */}
                    <div className="flex flex-wrap items-center gap-2">
                      {baseCases.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setUseCustomInput(false)
                            setActiveTestCaseIdx(idx)
                          }}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                            !isCustomActive && activeTestCaseIdx === idx
                              ? 'bg-purple-600 text-white shadow-sm'
                              : 'bg-white/5 text-slate-400 hover:bg-white/10'
                          }`}
                        >
                          Case {idx + 1}
                        </button>
                      ))}

                      {hasCustom && (
                        <button
                          type="button"
                          onClick={() => {
                            setUseCustomInput(true)
                            setActiveTestCaseIdx(customIdx)
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                            isCustomActive
                              ? 'bg-purple-600 text-white shadow-sm'
                              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                          }`}
                        >
                          <span>Case {customIdx + 1} (Custom)</span>
                        </button>
                      )}
                    </div>

                    {!isCustomActive ? (
                      <div className="flex flex-col gap-2 font-mono">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-sans">
                            Input:
                          </div>
                          <pre
                            className="card rounded-lg p-2.5 text-xs text-slate-200 overflow-x-auto"
                            style={{ background: 'var(--subbox-bg)' }}
                          >
                            {baseCases[activeTestCaseIdx]?.input}
                          </pre>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-sans">
                            Expected Output:
                          </div>
                          <pre
                            className="card rounded-lg p-2 text-xs text-purple-400 overflow-x-auto"
                            style={{ background: 'var(--subbox-bg)' }}
                          >
                            {baseCases[activeTestCaseIdx]?.expected}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-300">
                            Case {customIdx + 1} — Custom Test Input (replaces previous custom case)
                          </span>
                          {hasCustom && (
                            <button
                              type="button"
                              onClick={() => {
                                setCustomTestCaseInput('')
                                setUseCustomInput(false)
                                setActiveTestCaseIdx(0)
                              }}
                              className="text-[11px] font-semibold text-rose-400 hover:underline"
                            >
                              Remove Case {customIdx + 1}
                            </button>
                          )}
                        </div>
                        {baseCases[0]?.input && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-purple-500/20 bg-purple-500/5 px-2.5 py-1.5 text-[11px]">
                            <span className="text-slate-400 font-mono truncate">
                              Format example: {baseCases[0].input.replace(/\n/g, ' ↵ ')}
                            </span>
                            <button
                              type="button"
                              onClick={() => setCustomTestCaseInput(baseCases[0].input)}
                              className="shrink-0 font-semibold text-purple-400 hover:underline"
                            >
                              Use Example
                            </button>
                          </div>
                        )}
                        <textarea
                          value={customTestCaseInput}
                          onChange={(e) => setCustomTestCaseInput(e.target.value)}
                          placeholder={baseCases[0]?.input || 'Enter input matching the example format above...'}
                          className="card w-full h-24 p-2.5 font-mono text-xs rounded-xl outline-none focus:border-purple-400"
                          style={{ background: 'var(--input-bg)', color: 'var(--input-text)' }}
                        />
                        <p className="text-[10px] text-slate-400">
                          Click <strong>Run</strong> to execute Case 1–{customIdx} plus your Case {customIdx + 1} custom input and see the exact output.
                        </p>
                      </div>
                    )}
                  </div>
                )
              })()}

              {activeBottomTab === 'result' && (
                <div className="flex flex-col gap-2.5">
                  {isRunning || isSubmitting ? (
                    <div className="flex h-32 flex-col items-center justify-center gap-2 text-slate-400">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-purple-500 border-t-transparent" />
                      <span>{isSubmitting ? 'Evaluating all testcases...' : 'Running code...'}</span>
                    </div>
                  ) : submissionResult ? (
                    /* Submission Result View */
                    submissionResult.modelIntegrated === false ? (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 text-center space-y-1.5">
                        <span className="text-sm font-black text-amber-400">Model Not Integrated</span>
                        <p className="text-xs text-slate-300 max-w-md font-sans">
                          {submissionResult.notice}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {submissionResult.status === 'Accepted' ? (
                              <CheckCircle2 size={20} className="text-emerald-500" />
                            ) : (
                              <XCircle size={20} className="text-rose-500" />
                            )}
                            <span
                              className={`text-base font-black ${
                                submissionResult.status === 'Accepted' ? 'text-emerald-500' : 'text-rose-500'
                              }`}
                            >
                              {submissionResult.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
                            <span>{submissionResult.passedTestCases} / {submissionResult.totalTestCases} Passed</span>
                            {submissionResult.runtime && <span>{submissionResult.runtime}</span>}
                            {submissionResult.memory && <span>{submissionResult.memory}</span>}
                          </div>
                        </div>
                        {submissionResult.error && (
                          <pre className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-2.5 font-mono text-[11px] text-rose-400 whitespace-pre-wrap overflow-x-auto">
                            {submissionResult.error}
                          </pre>
                        )}
                        {Array.isArray(submissionResult.results) && submissionResult.results.length > 0 && (
                          <div className="space-y-1.5 font-mono">
                            {submissionResult.results.map((r) => (
                              <div
                                key={r.index}
                                className={`rounded-lg border p-2 text-[11px] ${
                                  r.passed
                                    ? 'border-emerald-500/25 bg-emerald-500/5'
                                    : 'border-rose-500/25 bg-rose-500/5'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className={r.passed ? 'font-bold text-emerald-400' : 'font-bold text-rose-400'}>
                                    {r.passed ? '✓' : '✗'} Case {r.index}{r.hidden ? ' (Hidden)' : ''}
                                  </span>
                                  <span className="text-slate-400">{r.runtimeMs} ms</span>
                                </div>
                                {!r.hidden && (
                                  <div className="mt-1 space-y-0.5 text-slate-300">
                                    <div>Expected: <span className="text-emerald-300">{r.expected}</span></div>
                                    <div>Output: <span className={r.passed ? 'text-emerald-300' : 'text-rose-300'}>{r.actual || '(empty)'}</span></div>
                                  </div>
                                )}
                                {r.stderr && <div className="mt-1 text-rose-400 whitespace-pre-wrap">{r.stderr}</div>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  ) : runResult ? (
                    /* Run Result View */
                    runResult.modelIntegrated === false ? (
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 text-center space-y-1.5">
                        <span className="text-sm font-black text-amber-400">Model Not Integrated</span>
                        <p className="text-xs text-slate-300 max-w-md font-sans">
                          {runResult.notice}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5 font-mono">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-sans">
                          <span
                            className={`text-sm font-black ${
                              runResult.status === 'Accepted' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {runResult.status}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {runResult.passedTestCases ?? 0} / {runResult.totalTestCases ?? 0} Passed • {runResult.runtime || '-'}
                          </span>
                        </div>
                        {runResult.error && (
                          <pre className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-2.5 text-[11px] text-rose-400 overflow-x-auto whitespace-pre-wrap">
                            {runResult.error}
                          </pre>
                        )}
                        {Array.isArray(runResult.results) && runResult.results.map((r) => {
                          const isCustomCase = !r.expected && r.index === runResult.results.length && customTestCaseInput.trim().length > 0
                          return (
                          <div
                            key={r.index}
                            className={`rounded-lg border p-2 text-[11px] space-y-0.5 ${
                              isCustomCase && !r.stderr
                                ? 'border-purple-500/30 bg-purple-500/5'
                                : r.passed
                                ? 'border-emerald-500/25 bg-emerald-500/5'
                                : 'border-rose-500/25 bg-rose-500/5'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className={
                                isCustomCase && !r.stderr
                                  ? 'font-bold text-purple-400'
                                  : r.passed
                                  ? 'font-bold text-emerald-400'
                                  : 'font-bold text-rose-400'
                              }>
                                {isCustomCase ? '★' : (r.passed ? '✓' : '✗')} Case {r.index}{isCustomCase ? ' (Custom)' : ''}
                              </span>
                              <span className="text-slate-400">{r.runtimeMs} ms</span>
                            </div>
                            <div className="text-slate-300">Input: <span className="text-slate-200">{r.input}</span></div>
                            {r.expected && <div className="text-slate-300">Expected: <span className="text-emerald-300">{r.expected}</span></div>}
                            <div className="text-slate-300">Output: <span className={isCustomCase && !r.stderr ? 'text-purple-300 font-bold' : (r.passed ? 'text-emerald-300' : 'text-rose-300')}>{r.actual || '(empty)'}</span></div>
                            {r.stdout && <div className="text-slate-400 whitespace-pre-wrap">Console: {r.stdout}</div>}
                            {r.stderr && <div className="text-rose-400 whitespace-pre-wrap">{r.stderr}</div>}
                          </div>
                          )
                        })}
                      </div>
                    )
                  ) : (
                    <div className="flex h-32 items-center justify-center text-slate-400">
                      Click <strong>Run</strong> or <strong>Submit</strong> to test your solution.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI Coding Assistant Drawer — Overlay drawer on Mobile/Tablet (< xl), docked right pane on Desktop (xl+) */}
        {aiOpen && (
          <>
            <div
              className="fixed inset-0 top-12 z-[75] bg-black/45 backdrop-blur-[2px] xl:hidden"
              onClick={() => setAiOpen(false)}
            />
            <aside
              className="fixed right-0 top-12 bottom-0 z-[80] flex w-full max-w-[390px] xl:static xl:z-auto xl:w-96 xl:max-w-none shrink-0 min-h-0 flex-col border-l overflow-hidden shadow-2xl transition-all"
              style={{ borderColor: 'var(--card-border)', backgroundColor: 'var(--side)' }}
            >
            {/* AI Header */}
            <div className="flex h-12 shrink-0 items-center justify-between border-b px-4"
              style={{ borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-purple-600/20 text-purple-600">
                  <Sparkles size={16} />
                </span>
                <div>
                  <h3 className="text-xs font-bold text-white">AI Coding Copilot</h3>
                  <span className="text-[10px] text-emerald-500 font-semibold">Ollama • Qwen3 4B</span>
                </div>
              </div>
              <button
                onClick={() => setAiOpen(false)}
                className="text-slate-400 hover:text-white p-1"
                title="Close Assistant"
              >
                <X size={16} />
              </button>
            </div>

            {/* Quick Action Badges */}
            <div className="border-b p-2 overflow-x-auto flex gap-1.5 scrollbar-none"
              style={{ borderColor: 'var(--card-border)', background: 'var(--subbox-bg)' }}
            >
              <button
                onClick={() => handleAiAction('hint')}
                className="btn-ghost shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1"
              >
                <Lightbulb size={12} className="text-amber-500" />
                <span>Hint L{aiHintLevel}</span>
              </button>
              <button
                onClick={() => handleAiAction('debug')}
                className="btn-ghost shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1"
              >
                <Bug size={12} className="text-rose-500" />
                <span>Debug</span>
              </button>
              <button
                onClick={() => handleAiAction('complexity')}
                className="btn-ghost shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1"
              >
                <BarChart3 size={12} className="text-purple-500" />
                <span>Complexity</span>
              </button>
              <button
                onClick={() => handleAiAction('optimize')}
                className="btn-ghost shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1"
              >
                <Zap size={12} className="text-cyan-500" />
                <span>Optimize</span>
              </button>
            </div>

            {/* Chat Body */}
            <div ref={aiChatContainerRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
              {aiChat.map((msg, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${
                    msg.from === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`rounded-2xl p-3 leading-relaxed shadow-sm max-w-[96%] ${
                      msg.from === 'user'
                        ? 'btn-grad keep-white text-white rounded-br-none whitespace-pre-line'
                        : 'card rounded-bl-none border w-full'
                    }`}
                    style={
                      msg.from !== 'user'
                        ? { background: 'var(--ai-msg-bg)', borderColor: 'var(--ai-msg-border)', color: 'var(--ai-msg-text)' }
                        : { color: '#ffffff' }
                    }
                  >
                    {msg.from === 'user' ? msg.text : <CopilotMarkdown content={msg.text} />}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs text-purple-400 card">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-500" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-500 [animation-delay:0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-500 [animation-delay:0.4s]" />
                  <span className="ml-1 text-[11px]">Thinking...</span>
                </div>
              )}
            </div>

            {/* Freeform Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (aiPrompt.trim()) handleAiAction('custom', aiPrompt)
              }}
              className="border-t p-2.5 flex items-center gap-2"
              style={{ borderColor: 'var(--card-border)', background: 'var(--subbox-bg)' }}
            >
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ask about this problem or code..."
                className="card flex-1 min-w-0 rounded-xl px-3 py-2 text-xs outline-none focus:border-purple-400"
                style={{ background: 'var(--input-bg)', color: 'var(--input-text)' }}
              />
              <button
                type="submit"
                disabled={!aiPrompt.trim() || aiLoading}
                className="btn-grad grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white disabled:opacity-40"
              >
                <Send size={13} />
              </button>
            </form>
          </aside>
          </>
        )}
      </div>
    </div>
  )
}
