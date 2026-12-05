import { useEffect, useState } from 'react'
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom'
import {
  Video,
  Mic,
  Volume2,
  ShieldCheck,
  ArrowLeft,
  Play,
  Sparkles,
  Send,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react'
import { api } from '../data/api.js'

export default function Placeholder({ title }) {
  const { slug } = useParams()
  const { state } = useLocation()
  const nav = useNavigate()
  const name = title || (slug || '').split('-').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' ')

  // Interview Session state
  const isInterviewSession = title === 'Interview Session'
  const sessionData = state?.session
  const config = state?.config || { type: 'Technical', company: 'Google', difficulty: 'Medium' }
  const [qIndex, setQIndex] = useState(0)
  const [answerText, setAnswerText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [lastEval, setLastEval] = useState(null)
  const [finalReport, setFinalReport] = useState(null)

  // Interview History state
  const isHistory = title === 'Interview History'
  const [historyList, setHistoryList] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    if (isHistory) {
      setHistoryLoading(true)
      api
        .getInterviewHistory()
        .then((res) => setHistoryList(Array.isArray(res) ? res : []))
        .catch(() => {})
        .finally(() => setHistoryLoading(false))
    }
  }, [isHistory])

  if (isInterviewSession) {
    const questions = sessionData?.questions || []
    const currentQuestion = questions[qIndex]

    const handleSubmitAnswer = async (e) => {
      e.preventDefault()
      if (!sessionData?.sessionId || !currentQuestion || !answerText.trim()) return
      setSubmitting(true)
      try {
        const res = await api.submitInterviewAnswer(sessionData.sessionId, {
          questionId: currentQuestion.id,
          transcript: answerText.trim(),
        })
        setLastEval(res.evaluation)
        setAnswerText('')
        if (res.completed && res.report) {
          setFinalReport(res.report)
        } else if (qIndex + 1 < questions.length) {
          setQIndex((i) => i + 1)
        }
      } catch {
        // ignore
      } finally {
        setSubmitting(false)
      }
    }

    return (
      <div className="mx-auto max-w-3xl pb-10">
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => nav('/mock-interview')}
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-purple-600 transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to Setup</span>
          </button>
          <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{finalReport ? 'Session Completed' : `Question ${qIndex + 1} of ${Math.max(questions.length, 1)}`}</span>
          </div>
        </div>

        <div className="card overflow-hidden p-8 text-center space-y-5">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-amber-500/30 bg-amber-500/15 text-amber-400">
            <Video size={30} />
          </div>

          <div className="space-y-2">
            <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-400">
              Model Not Integrated
            </span>
            <h1 className="text-xl font-black text-white sm:text-2xl">
              AI Interview Model Is Not Integrated Yet
            </h1>
            <p className="mx-auto max-w-lg text-xs sm:text-sm text-slate-300 leading-relaxed">
              The live AI Interview ML model (voice/video analysis and automated scoring) is not connected yet.
              Once integrated, your {config.company} {config.type} ({config.difficulty}) simulation will launch directly here.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/mock-interview" className="btn-ghost rounded-full px-6 py-2.5 text-xs font-semibold">
              Back to Interview Setup
            </Link>
            <Link to="/dashboard" className="btn-grad rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-lg">
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (isHistory) {
    return (
      <div className="space-y-6 pb-10">
        <div className="card rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="icon-tile grid h-11 w-11 place-items-center rounded-2xl">
              <CalendarDays size={22} className="text-white" />
            </span>
            <div>
              <h1 className="text-2xl font-black text-white">Interview History</h1>
              <p className="text-xs text-slate-400">Past AI mock interview sessions &amp; persisted evaluator reports</p>
            </div>
          </div>
          <Link to="/mock-interview" className="btn-grad rounded-xl px-4 py-2 text-xs font-bold text-white">
            + New Mock Interview
          </Link>
        </div>

        {historyLoading ? (
          <div className="card rounded-3xl p-8 text-center text-xs text-slate-400">Loading interview history...</div>
        ) : historyList.length === 0 ? (
          <div className="card rounded-3xl p-8 text-center text-xs text-slate-400">
            No completed mock interviews yet. Launch your first simulation!
          </div>
        ) : (
          <div className="space-y-3">
            {historyList.map((item) => (
              <div key={item.id} className="card card-hover rounded-2xl p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{item.topic}</h3>
                    <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-bold text-purple-400">
                      {item.difficulty}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {item.mode} • {item.durationMinutes} mins • {item.date}
                  </p>
                  <p className="text-xs text-slate-300 italic">&ldquo;{item.recommendations}&rdquo;</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-semibold text-slate-400 block">Overall Score</span>
                  <span className="font-mono text-2xl font-black text-white">{item.score}%</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="card card-hover mx-auto mt-12 max-w-xl p-8 text-center">
      <div
        className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border"
        style={{
          background: 'var(--tile-bg)',
          borderColor: 'var(--tile-border)',
          color: 'var(--tile-text)',
        }}
      >
        <ShieldCheck size={28} />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-white">{name}</h1>
      <p className="mt-2 text-xs text-slate-400">
        Your Intervexa AI workspace is connected to the Spring Boot &amp; MySQL backend.
      </p>
      <Link
        to="/dashboard"
        className="btn-grad mt-6 inline-block rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-lg"
      >
        Back to Dashboard
      </Link>
    </div>
  )
}
