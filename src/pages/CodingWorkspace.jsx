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
import { useAuth } from '../context/AuthContext.jsx'

export default function CodingWorkspace() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const problemId = parseInt(id || '1', 10)

  const [problem, setProblem] = useState(null)
  const [language, setLanguage] = useState('javascript')
  const [code, setCode] = useState('')
  const [aiActions, setAiActions] = useState([])
  const [activeLeftTab, setActiveLeftTab] = useState('description')
  const [activeBottomTab, setActiveBottomTab] = useState('testcases')
  const [activeTestCaseIdx, setActiveTestCaseIdx] = useState(0)
  const [customTestCaseInput, setCustomTestCaseInput] = useState('')
  const [useCustomInput, setUseCustomInput] = useState(false)
  const [mobileView, setMobileView] = useState('problem')

  const [isRunning, setIsRunning] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [runResult, setRunResult] = useState(null)
  const [submissionResult, setSubmissionResult] = useState(null)
  const [isBookmarked, setIsBookmarked] = useState(false)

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
      setCode(problem.savedCode?.[newLang] || problem.starterCode?.[newLang] || '')
    }
  }

  const handleCodeChange = (val) => {
    const next = val || ''
    setCode(next)
    if (problem) {
      problem.savedCode = { ...(problem.savedCode || {}), [language]: next }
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
      const res = await api.runCode({
        problemId: problem.id,
        language,
        code,
        customInput: useCustomInput ? customTestCaseInput : null,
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
              className="rounded p-1 text-slate-400 hover:bg-purple-500/10 hover:text-white"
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

          {/* Language Selector */}
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none cursor-pointer"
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
            className="rounded-lg p-1.5 text-slate-400 hover:text-purple-600 transition-colors"
            title="Reset to Template"
          >
            <RotateCcw size={15} />
          </button>

          {/* Run Code Button */}
          <button
            onClick={handleRunCode}
            disabled={isRunning || isSubmitting}
            className="btn-ghost flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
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
            className="btn-grad flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-white shadow-md disabled:opacity-50"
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
          >
            <Sparkles size={14} className="text-purple-500" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>
        </div>
      </header>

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
              { id: 'solutions', label: 'Solutions', icon: FileCode },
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

            {/* Solutions Tab */}
            {activeLeftTab === 'solutions' && (
              <div className="flex flex-col gap-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">Reference Solution ({language.toUpperCase()})</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(problem.starterCode?.[language] || '')
                      alert('Solution copied to clipboard!')
                    }}
                    className="flex items-center gap-1 text-[11px] font-semibold text-purple-600 hover:underline"
                  >
                    <Copy size={12} />
                    <span>Copy Code</span>
                  </button>
                </div>
                <pre className="card overflow-x-auto rounded-xl p-4 font-mono text-xs text-slate-200">
                  {problem.starterCode?.[language] || '// Solution template'}
                </pre>
              </div>
            )}

            {/* Submissions Tab */}
            {activeLeftTab === 'submissions' && (
              <div className="flex flex-col gap-3">
                <div className="text-xs font-bold text-slate-400">Your Submission History for #{problem.id}</div>
                {problem.submissions?.length === 0 ? (
                  <div className="card rounded-xl p-6 text-center text-xs text-slate-400">
                    No submissions yet. Write your code and click <strong>Submit</strong>!
                  </div>
                ) : (
                  problem.submissions?.map((s) => (
                    <div
                      key={s.id}
                      className="card rounded-xl p-3 flex items-center justify-between text-xs"
                      style={{ background: 'var(--subbox-bg)' }}
                    >
                      <div className="flex items-center gap-2.5">
                        {s.status === 'Accepted' ? (
                          <CheckCircle2 size={16} className="text-emerald-500" />
                        ) : (
                          <XCircle size={16} className="text-rose-500" />
                        )}
                        <div>
                          <div className={`font-bold ${s.status === 'Accepted' ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {s.status}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(s.timestamp).toLocaleDateString()} • {s.language}
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-[11px] font-mono text-slate-300">
                        <div>{s.runtime}</div>
                        <div className="text-slate-400 text-[10px]">{s.memory}</div>
                      </div>
                    </div>
                  ))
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

          {/* Bottom Test Cases & Execution Panel */}
          <div
            className="flex h-[210px] shrink-0 min-w-0 flex-col border-t overflow-hidden"
            style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
          >
            {/* Bottom Tabs */}
            <div className="flex items-center justify-between border-b px-3" style={{ borderColor: 'var(--card-border)' }}>
              <div className="flex items-center">
                <button
                  onClick={() => setActiveBottomTab('testcases')}
                  className={`border-b-2 px-3 py-2 text-xs font-semibold transition-all ${
                    activeBottomTab === 'testcases'
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  Test Cases
                </button>
                <button
                  onClick={() => setActiveBottomTab('result')}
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

              {activeBottomTab === 'testcases' && (
                <button
                  onClick={() => setUseCustomInput((v) => !v)}
                  className={`text-[11px] font-semibold transition-colors ${
                    useCustomInput ? 'text-purple-600' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {useCustomInput ? '✓ Custom Input Enabled' : '+ Custom Input'}
                </button>
              )}
            </div>

            {/* Bottom Tab Content */}
            <div className="flex-1 overflow-y-auto p-3 text-xs">
              {activeBottomTab === 'testcases' && (
                <div className="flex flex-col gap-2.5">
                  {!useCustomInput ? (
                    <>
                      {/* Case selector pills */}
                      <div className="flex items-center gap-2">
                        {problem.testCases?.map((tc, idx) => (
                          <button
                            key={idx}
                            onClick={() => setActiveTestCaseIdx(idx)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                              activeTestCaseIdx === idx
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'bg-white/5 text-slate-400 hover:bg-white/10'
                            }`}
                          >
                            Case {idx + 1}
                          </button>
                        ))}
                      </div>

                      {/* Active Case input view */}
                      <div className="flex flex-col gap-2 font-mono">
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-sans">
                            Input:
                          </div>
                          <pre className="card rounded-lg p-2.5 text-xs text-slate-200 overflow-x-auto"
                            style={{ background: 'var(--subbox-bg)' }}
                          >
                            {problem.testCases?.[activeTestCaseIdx]?.input}
                          </pre>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1 font-sans">
                            Expected Output:
                          </div>
                          <pre className="card rounded-lg p-2 text-xs text-purple-400 overflow-x-auto"
                            style={{ background: 'var(--subbox-bg)' }}
                          >
                            {problem.testCases?.[activeTestCaseIdx]?.expected}
                          </pre>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div>
                      <div className="text-xs font-semibold text-slate-300 mb-1">Custom Testcase Input:</div>
                      <textarea
                        value={customTestCaseInput}
                        onChange={(e) => setCustomTestCaseInput(e.target.value)}
                        placeholder={`Enter input matching constraints, e.g.:\n[2, 7, 11, 15]\n9`}
                        className="card w-full h-24 p-2.5 font-mono text-xs rounded-xl outline-none focus:border-purple-400"
                        style={{ background: 'var(--input-bg)', color: 'var(--input-text)' }}
                      />
                    </div>
                  )}
                </div>
              )}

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
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {submissionResult.status === 'Accepted' ? (
                              <CheckCircle2 size={22} className="text-emerald-500" />
                            ) : (
                              <XCircle size={22} className="text-rose-500" />
                            )}
                            <span
                              className={`text-lg font-black ${
                                submissionResult.status === 'Accepted' ? 'text-emerald-500' : 'text-rose-500'
                              }`}
                            >
                              {submissionResult.status}
                            </span>
                          </div>
                          <span className="text-xs text-slate-400 font-mono">
                            {submissionResult.passedTestCases} / {submissionResult.totalTestCases} Testcases Passed
                          </span>
                        </div>
                        {submissionResult.error && (
                          <pre className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-2.5 font-mono text-xs text-rose-400">
                            {submissionResult.error}
                          </pre>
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
                        {runResult.error && (
                          <pre className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-2.5 text-xs text-rose-400 overflow-x-auto whitespace-pre-wrap">
                            {runResult.error}
                          </pre>
                        )}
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

        {/* AI Coding Assistant Drawer (Collapsible Right Side) */}
        {aiOpen && (
          <aside className="flex w-80 lg:w-96 shrink-0 min-h-0 flex-col border-l overflow-hidden shadow-2xl transition-all"
            style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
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
                  <span className="text-[10px] text-emerald-500 font-semibold">Gemini 1.5 Pro</span>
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
                    className={`rounded-2xl p-3 leading-relaxed whitespace-pre-line shadow-sm max-w-[95%] ${
                      msg.from === 'user'
                        ? 'btn-grad text-white rounded-br-none'
                        : 'card rounded-bl-none border'
                    }`}
                    style={
                      msg.from !== 'user'
                        ? { background: 'var(--ai-msg-bg)', borderColor: 'var(--ai-msg-border)', color: 'var(--ai-msg-text)' }
                        : {}
                    }
                  >
                    {msg.text}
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
        )}
      </div>
    </div>
  )
}
