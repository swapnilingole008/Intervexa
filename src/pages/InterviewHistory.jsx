import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, X, Trophy, Play, Download, TrendingUp, Bot, User } from 'lucide-react'
import { api } from '../data/api.js'
import ModalPortal from '../components/ModalPortal.jsx'

export default function InterviewHistory() {
  const nav = useNavigate()
  const [historyList, setHistoryList] = useState([])
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [visibleCount, setVisibleCount] = useState(5)

  useEffect(() => {
    api
      .getInterviewHistory()
      .then((res) => setHistoryList(Array.isArray(res) ? res : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const openReport = async (item) => {
    if (item.status !== 'COMPLETED') {
      nav(`/mock-interview/session?sessionId=${item.id}`)
      return
    }
    setDetailLoading(true)
    setDetail({ summary: item, report: null })
    try {
      const full = await api.getInterviewReport(item.id)
      setDetail({ summary: item, report: full })
    } catch {
      setDetail({ summary: item, report: null })
    } finally {
      setDetailLoading(false)
    }
  }

  const downloadReport = (item, report) => {
    const blob = new Blob([JSON.stringify({ summary: item, report }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `intervexa-interview-${item.id}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const completed = historyList.filter((h) => h.status === 'COMPLETED' && h.score > 0)
  const latestScore = completed[0]?.score ?? null
  const prevScore = completed[1]?.score ?? null
  const delta = latestScore != null && prevScore != null ? latestScore - prevScore : null

  return (
    <div className="space-y-6 pb-10">
      <div className="card rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="icon-tile grid h-11 w-11 place-items-center rounded-2xl">
            <CalendarDays size={22} className="text-white" />
          </span>
          <div>
            <h1 className="text-2xl font-black text-white">Interview History</h1>
            <p className="text-xs text-slate-400">
              Complete MySQL-persisted interviews, ordered Q&amp;A replays, and skill comparison
            </p>
          </div>
        </div>
        <Link to="/mock-interview" className="btn-grad keep-white rounded-xl px-4 py-2 text-xs font-bold">
          + New Mock Interview
        </Link>
      </div>

      {/* Performance Comparison Summary */}
      {completed.length >= 2 && (
        <div className="card rounded-3xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp size={16} className="text-purple-500" />
              <span>Performance Comparison Across Recent Interviews</span>
            </h2>
            {delta != null && (
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${delta >= 0 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                {delta >= 0 ? `+${delta}%` : `${delta}%`} vs previous
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-purple-500/15 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 pr-3">Interview</th>
                  <th className="py-2 px-3">Mode</th>
                  <th className="py-2 px-3">Overall</th>
                  <th className="py-2 px-3">Technical</th>
                  <th className="py-2 px-3">Problem Solving</th>
                  <th className="py-2 px-3">Communication</th>
                  <th className="py-2 pl-3">Readiness</th>
                </tr>
              </thead>
              <tbody>
                {completed.slice(0, 6).map((c) => (
                  <tr key={c.id} className="border-b border-purple-500/10 last:border-0">
                    <td className="py-2 pr-3 font-semibold text-white">{c.company || c.topic}</td>
                    <td className="py-2 px-3 text-slate-400">{c.sessionMode || 'LEARNING'}</td>
                    <td className="py-2 px-3 font-mono font-bold text-emerald-500">{c.score}%</td>
                    <td className="py-2 px-3 font-mono text-slate-300">{c.technicalScore != null ? `${c.technicalScore}%` : '—'}</td>
                    <td className="py-2 px-3 font-mono text-slate-300">{c.problemSolvingScore != null ? `${c.problemSolvingScore}%` : '—'}</td>
                    <td className="py-2 px-3 font-mono text-slate-300">{c.communicationScore != null ? `${c.communicationScore}%` : '—'}</td>
                    <td className="py-2 pl-3 font-mono text-amber-500">{c.companyReadinessScore != null ? `${c.companyReadinessScore}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card rounded-3xl p-8 text-center text-xs text-slate-400">Loading interview history...</div>
      ) : historyList.length === 0 ? (
        <div className="card rounded-3xl p-8 text-center text-xs text-slate-400">
          No interviews yet. Launch your first adaptive AI mock interview!
        </div>
      ) : (
        <div className="space-y-3">
          {historyList.slice(0, visibleCount).map((item) => {
            const isCompleted = item.status === 'COMPLETED'
            return (
              <div
                key={item.id}
                onClick={() => openReport(item)}
                className="card card-hover cursor-pointer rounded-2xl p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{item.topic}</h3>
                    {item.jobRole && <span className="text-[11px] text-slate-400">({item.jobRole})</span>}
                    <span className="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[10px] font-bold text-purple-500">
                      {item.difficulty}
                    </span>
                    <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-bold text-indigo-400">
                      {item.sessionMode || 'LEARNING'}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${isCompleted ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{item.date}</p>
                  <p className="text-xs text-slate-300 italic">&ldquo;{item.recommendations}&rdquo;</p>
                </div>
                <div className="text-right shrink-0 flex sm:flex-col items-center sm:items-end gap-2">
                  {isCompleted ? (
                    <>
                      <span className="text-[10px] font-semibold text-slate-400 block">Overall Score</span>
                      <span className="font-mono text-2xl font-black text-white">{item.score}%</span>
                    </>
                  ) : (
                    <span className="btn-grad keep-white inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold">
                      <Play size={12} />
                      <span>Resume</span>
                    </span>
                  )}
                </div>
              </div>
            )
          })}

          {historyList.length > 5 && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
              {visibleCount < historyList.length && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => Math.min(c + 5, historyList.length))}
                  className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold"
                >
                  <span>Show More (+{Math.min(5, historyList.length - visibleCount)})</span>
                </button>
              )}
              {visibleCount > 5 && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(5)}
                  className="rounded-xl border border-purple-500/20 px-4 py-2 text-xs font-semibold text-slate-400 hover:text-purple-400"
                >
                  Show Less
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Full Report & Conversation Replay Modal (Portaled for full-screen blur!) */}
      {detail && (
        <ModalPortal>
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div
            className="card w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 space-y-5 shadow-2xl"
            style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
          >
            <div className="flex items-start justify-between border-b border-purple-500/15 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-purple-500/15 text-purple-500">
                  <Trophy size={18} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-white">{detail.summary.topic}</h2>
                  <p className="text-[11px] text-slate-400">{detail.summary.date} • {detail.summary.sessionMode || 'LEARNING'} • {detail.summary.difficulty}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {detail.report && (
                  <button
                    type="button"
                    onClick={() => downloadReport(detail.summary, detail.report)}
                    className="btn-ghost inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold"
                  >
                    <Download size={13} />
                    <span>Download</span>
                  </button>
                )}
                <button onClick={() => setDetail(null)} className="text-slate-400 hover:text-white p-1">
                  <X size={18} />
                </button>
              </div>
            </div>

            {detailLoading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading full conversation &amp; report...</div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-center">
                  {[
                    { label: 'Overall', val: detail.report?.overallScore ?? detail.summary.score, cls: 'text-emerald-500' },
                    { label: 'Technical', val: detail.report?.technicalScore ?? detail.summary.technicalScore, cls: 'text-purple-500' },
                    { label: 'Coding', val: detail.report?.codingScore, cls: 'text-sky-500' },
                    { label: 'Problem Solv.', val: detail.report?.problemSolvingScore ?? detail.summary.problemSolvingScore, cls: 'text-indigo-400' },
                    { label: 'Readiness', val: detail.report?.companyReadinessScore ?? detail.summary.companyReadinessScore, cls: 'text-amber-500' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-xl border border-purple-500/15 bg-purple-500/5 p-2.5">
                      <span className="block text-[9px] font-bold uppercase text-slate-400">{s.label}</span>
                      <span className={`font-mono text-lg font-black ${s.cls}`}>{s.val != null ? `${s.val}%` : '—'}</span>
                    </div>
                  ))}
                </div>

                {detail.report?.readinessExplanation && (
                  <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] text-slate-300">
                    <strong className="text-amber-500">Evidence Note: </strong>{detail.report.readinessExplanation}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <span className="block text-[10px] font-bold uppercase text-emerald-500 mb-1">Strengths</span>
                    <p className="text-slate-300">{detail.report?.strengths || detail.summary.strengths}</p>
                  </div>
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <span className="block text-[10px] font-bold uppercase text-amber-500 mb-1">Weaknesses &amp; Gaps</span>
                    <p className="text-slate-300">{detail.report?.weaknesses || detail.summary.weaknesses || detail.summary.recommendations}</p>
                  </div>
                </div>

                {Array.isArray(detail.report?.session?.questions) && detail.report.session.questions.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Ordered Conversation Replay</h3>
                    {detail.report.session.questions.map((q) => (
                      <div key={q.id} className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-3.5 space-y-2 text-xs">
                        <div className="flex items-start gap-2">
                          <Bot size={14} className="text-purple-500 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <span className="text-[10px] font-bold text-purple-500">Q{q.questionNumber} • {q.topic} ({q.difficulty})</span>
                            <p className="font-semibold text-white">{q.questionText}</p>
                          </div>
                        </div>
                        {q.evaluation?.transcript && (
                          <div className="flex items-start gap-2 pl-2 border-l-2 border-indigo-500/40">
                            <User size={13} className="text-indigo-400 shrink-0 mt-0.5" />
                            <div className="space-y-0.5">
                              <p className="text-slate-300">{q.evaluation.transcript}</p>
                              <p className="text-[10px] text-slate-400">
                                {q.evaluation.responseClassification} • Weighted: {q.evaluation.weightedScore != null ? `${Math.round(q.evaluation.weightedScore)}%` : '—'} • {q.evaluation.feedback}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setDetail(null)} className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold">
                Close
              </button>
              <Link to="/mock-interview" className="btn-grad keep-white rounded-xl px-4 py-2 text-xs font-bold">
                Practice Again
              </Link>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </div>
  )
}
