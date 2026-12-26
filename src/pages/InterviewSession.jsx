import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Clock,
  Mic,
  MicOff,
  Sparkles,
  Volume2,
  AlertCircle,
  Trophy,
  Bot,
  User,
  Radio,
  RotateCcw,
  PhoneOff,
  Lightbulb,
  BookOpen,
  Download,
  GraduationCap,
  ClipboardCheck,
  Target,
  CheckCircle2,
  AlertTriangle,
  History,
} from 'lucide-react'
import { api } from '../data/api.js'
import Robot from '../assets/illustrations/Robot.jsx'

const MAX_TURNS = 6
const NO_VOICE_TIMEOUT_MS = 30000

const CLS_META = {
  CORRECT: { label: 'Correct Answer', cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
  PARTIALLY_CORRECT: { label: 'Partially Correct', cls: 'bg-sky-500/15 text-sky-500 border-sky-500/30' },
  INCORRECT: { label: 'Incorrect Answer', cls: 'bg-rose-500/15 text-rose-500 border-rose-500/30' },
  UNKNOWN_NOT_ATTEMPTED: { label: 'Unknown / Not Attempted', cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
  NEEDS_CLARIFICATION: { label: 'Needs Clarification', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  OFF_TOPIC: { label: 'Off-Topic', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' },
  CONCEPTUAL_CONFUSION: { label: 'Conceptual Confusion', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
}

const SOURCE_LABELS = {
  AI_GENERATED_COMPANY_STYLE: 'AI-Generated Practice',
  COMMONLY_REPORTED_TOPIC: 'Commonly Reported Topic',
  CURATED_TOPIC: 'Curated Topic',
  VERIFIED_HISTORICAL: 'Verified Historical',
  ADAPTIVE_FOLLOW_UP: 'Adaptive Follow-Up',
  RESUME_RAG: 'Based on Your Resume',
  INTERVIEW_INTRO: 'Opening Warm-Up',
}

function buildMessages(session) {
  const qs = session?.questions || []
  const msgs = []
  qs.forEach((q) => {
    msgs.push({
      id: `q-${q.id}`,
      from: 'ai',
      questionId: q.id,
      questionNumber: q.questionNumber,
      topic: q.topic,
      difficulty: q.difficulty,
      questionType: q.questionType,
      questionSource: q.questionSource,
      hintText: q.hintText,
      text: q.questionText,
    })
    if (q.evaluation?.transcript) {
      msgs.push({
        id: `a-${q.id}`,
        from: 'user',
        text: q.evaluation.transcript,
        evaluation: q.evaluation,
      })
    }
    if (q.explanationText) {
      msgs.push({
        id: `exp-${q.id}`,
        from: 'explanation',
        text: q.explanationText,
      })
    }
  })
  return msgs
}

export default function InterviewSession() {
  const { state } = useLocation()
  const [searchParams] = useSearchParams()
  const nav = useNavigate()

  const querySessionId = searchParams.get('sessionId')
  const [session, setSession] = useState(state?.session || null)
  const [loading, setLoading] = useState(!state?.session && Boolean(querySessionId))
  const [error, setError] = useState('')

  const [started, setStarted] = useState(false)
  const [stage, setStage] = useState('idle') // 'idle' | 'speaking' | 'listening' | 'thinking' | 'muted' | 'redirect'
  const [micMuted, setMicMuted] = useState(false)

  const [messages, setMessages] = useState(() => (state?.session ? buildMessages(state.session) : []))
  const [activeQuestion, setActiveQuestion] = useState(() => {
    const qs = state?.session?.questions || []
    return qs.length > 0 ? qs[qs.length - 1] : null
  })
  const [currentAiSubtitle, setCurrentAiSubtitle] = useState(() => {
    const qs = state?.session?.questions || []
    return qs.length > 0 ? qs[qs.length - 1].questionText : ''
  })
  const [liveCaption, setLiveCaption] = useState('')
  const [showHint, setShowHint] = useState(false)

  const [knowledgeProfile, setKnowledgeProfile] = useState(() => state?.session?.knowledgeProfile || {
    knownConcepts: [], masteredConcepts: [], weakConcepts: [], unknownConcepts: [], revisionTopics: [],
  })
  const [currentDifficulty, setCurrentDifficulty] = useState(() => state?.session?.currentDifficulty || state?.session?.difficulty || 'BEGINNER')
  const [latestEval, setLatestEval] = useState(() => {
    const qs = state?.session?.questions || []
    for (let i = qs.length - 1; i >= 0; i--) {
      if (qs[i].evaluation) return qs[i].evaluation
    }
    return null
  })
  const [evalScores, setEvalScores] = useState(() => {
    const qs = state?.session?.questions || []
    return qs.map((q) => q.evaluation?.weightedScore).filter((s) => typeof s === 'number')
  })
  const [turnCount, setTurnCount] = useState(() => {
    const qs = state?.session?.questions || []
    return qs.filter((q) => q.evaluation && q.evaluation.responseClassification !== 'OFF_TOPIC').length
  })

  const [finishing, setFinishing] = useState(false)
  const [finalReport, setFinalReport] = useState(state?.session?.report || null)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [introRetryRequired, setIntroRetryRequired] = useState(false)
  const [offTopicWarningCount, setOffTopicWarningCount] = useState(() => state?.session?.offTopicWarningCount || 0)
  const [rollingSummary, setRollingSummary] = useState(() => state?.session?.rollingSummary || '')

  // Inner transcript container ref (scroll ONLY this box — never clip the navbar!)
  const transcriptBoxRef = useRef(null)
  const turnStartRef = useRef(Date.now())

  // Speech refs (avoid stale closures in Web Speech callbacks)
  const recognitionRef = useRef(null)
  const finalTranscriptRef = useRef('')
  const interimRef = useRef('')
  const noVoiceTimerRef = useRef(null)
  const ttsFallbackTimerRef = useRef(null)
  const lastVoiceAtRef = useRef(Date.now())
  const lastCaptionRef = useRef('')
  const stageRef = useRef('idle')
  const micMutedRef = useRef(false)
  const sendingRef = useRef(false)
  const finishedRef = useRef(false)
  const activeQuestionRef = useRef(activeQuestion)
  const [noVoiceWarning, setNoVoiceWarning] = useState(false)
  const [silenceSecLeft, setSilenceSecLeft] = useState(null)

  const speechSupported =
    typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  const ttsSupported = typeof window !== 'undefined' && Boolean(window.speechSynthesis)

  useEffect(() => { stageRef.current = stage }, [stage])
  useEffect(() => { micMutedRef.current = micMuted }, [micMuted])
  useEffect(() => { activeQuestionRef.current = activeQuestion }, [activeQuestion])
  useEffect(() => { finishedRef.current = Boolean(finalReport) }, [finalReport])

  // Load session when refreshing page or resuming from History
  useEffect(() => {
    const id = querySessionId || state?.session?.sessionId
    if (!state?.session && id) {
      setLoading(true)
      api
        .getInterviewSession(id)
        .then((res) => {
          setSession(res)
          setMessages(buildMessages(res))
          setKnowledgeProfile(res.knowledgeProfile || {
            knownConcepts: [], masteredConcepts: [], weakConcepts: [], unknownConcepts: [], revisionTopics: [],
          })
          setCurrentDifficulty(res.currentDifficulty || res.difficulty || 'BEGINNER')
          setOffTopicWarningCount(res.offTopicWarningCount || 0)
          setRollingSummary(res.rollingSummary || '')
          const qs = res.questions || []
          const lastQ = qs.length > 0 ? qs[qs.length - 1] : null
          setActiveQuestion(lastQ)
          setCurrentAiSubtitle(lastQ?.questionText || '')
          setTurnCount(qs.filter((q) => q.evaluation && q.evaluation.responseClassification !== 'OFF_TOPIC').length)
          setEvalScores(qs.map((q) => q.evaluation?.weightedScore).filter((s) => typeof s === 'number'))
          for (let i = qs.length - 1; i >= 0; i--) {
            if (qs[i].evaluation) {
              setLatestEval(qs[i].evaluation)
              break
            }
          }
          if (res.report) setFinalReport(res.report)
        })
        .catch((err) => setError(err.message || 'Unable to load interview session.'))
        .finally(() => setLoading(false))
    }
  }, [querySessionId, state?.session])

  useEffect(() => {
    if (!started || finalReport || !session) return
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [started, finalReport, session])

  // Scroll ONLY the inner reference transcript container (never moves the outer page/navbar!)
  useEffect(() => {
    const box = transcriptBoxRef.current
    if (box) {
      box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
    }
  }, [messages, stage])

  useEffect(() => {
    return () => {
      cleanupAudio()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const clearNoVoiceTimer = () => {
    if (noVoiceTimerRef.current) {
      clearInterval(noVoiceTimerRef.current)
      noVoiceTimerRef.current = null
    }
    setSilenceSecLeft(null)
  }

  const clearTtsFallback = () => {
    if (ttsFallbackTimerRef.current) {
      clearTimeout(ttsFallbackTimerRef.current)
      ttsFallbackTimerRef.current = null
    }
  }

  // Rock-solid 1s interval watchdog: repeats current question aloud after 30s of zero voice!
  const armNoVoiceWatchdog = () => {
    clearNoVoiceTimer()
    lastVoiceAtRef.current = Date.now()
    noVoiceTimerRef.current = setInterval(() => {
      if (sendingRef.current || finishedRef.current || micMutedRef.current) {
        setSilenceSecLeft(null)
        return
      }
      if (stageRef.current !== 'listening') {
        setSilenceSecLeft(null)
        return
      }
      const pending = (finalTranscriptRef.current + interimRef.current).trim()
      if (pending.length > 0) {
        setSilenceSecLeft(null)
        return
      }
      const elapsedSec = Math.floor((Date.now() - lastVoiceAtRef.current) / 1000)
      const remaining = Math.max(0, Math.round(NO_VOICE_TIMEOUT_MS / 1000) - elapsedSec)
      setSilenceSecLeft(elapsedSec >= 5 ? remaining : null)

      if (elapsedSec * 1000 >= NO_VOICE_TIMEOUT_MS) {
        lastVoiceAtRef.current = Date.now()
        clearNoVoiceTimer()
        setNoVoiceWarning(true)
        const q = activeQuestionRef.current?.questionText || ''
        const prompt = q
          ? `I'm not getting your voice right now. Please check your microphone and answer: ${q}`
          : "I'm not getting your voice right now. Whenever you're ready, please speak your answer."
        speakAndThenListen(prompt, true, true)
      }
    }, 1000)
  }

  const stopListening = () => {
    clearNoVoiceTimer()
    if (recognitionRef.current) {
      const r = recognitionRef.current
      recognitionRef.current = null
      r.onresult = null
      r.onerror = null
      r.onend = null
      try { r.stop() } catch { /* ignore */ }
    }
  }

  const cleanupAudio = () => {
    clearTtsFallback()
    stopListening()
    if (ttsSupported) {
      try { window.speechSynthesis.cancel() } catch { /* ignore */ }
    }
  }

  const pickBestVoice = () => {
    if (!ttsSupported) return null
    const voices = window.speechSynthesis.getVoices() || []
    return (
      voices.find((v) => /en-IN|en-US|en-GB/i.test(v.lang) && /natural|neural|google|aria|guy|samantha/i.test(v.name)) ||
      voices.find((v) => /en/i.test(v.lang)) ||
      voices[0] ||
      null
    )
  }

  const speakAndThenListen = (text, isRedirect = false, keepListeningAfter = true) => {
    clearTtsFallback()
    stopListening()
    setLiveCaption('')
    lastCaptionRef.current = ''
    setCurrentAiSubtitle(text)

    const finishSpeaking = () => {
      clearTtsFallback()
      if (finishedRef.current || sendingRef.current) return
      if (keepListeningAfter && !micMutedRef.current) {
        startListening()
      } else {
        setStage(micMutedRef.current ? 'muted' : 'idle')
      }
    }

    if (!ttsSupported || !text) {
      finishSpeaking()
      return
    }

    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      const voice = pickBestVoice()
      if (voice) utter.voice = voice
      utter.rate = 0.98
      utter.pitch = 1.0

      setStage(isRedirect ? 'redirect' : 'speaking')

      let handled = false
      const doneOnce = () => {
        if (handled) return
        handled = true
        finishSpeaking()
      }

      utter.onend = doneOnce
      utter.onerror = doneOnce
      // Safety fallback: Chrome/Edge sometimes drops utter.onend on longer utterances.
      // Guarantee mic & 30s no-voice watchdog always start after estimated speech duration.
      const estMs = Math.min(22000, Math.max(4500, text.length * 90))
      ttsFallbackTimerRef.current = setTimeout(doneOnce, estMs)

      window.speechSynthesis.speak(utter)
    } catch {
      finishSpeaking()
    }
  }

  const startListening = () => {
    if (!speechSupported || sendingRef.current || finishedRef.current || micMutedRef.current) return
    stopListening()
    finalTranscriptRef.current = ''
    interimRef.current = ''
    setLiveCaption('')
    setNoVoiceWarning(false)
    turnStartRef.current = Date.now()

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const rec = new SpeechRecognition()
    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true

    rec.onresult = (event) => {
      if (sendingRef.current) return
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscriptRef.current += chunk + ' '
        } else {
          interim += chunk
        }
      }
      interimRef.current = interim
      const combined = (finalTranscriptRef.current + interim).trim()
      setLiveCaption(combined)

      // Candidate spoke real words! Update last-voice timestamp and stop the countdown.
      // NEVER auto-submit on pauses — wait strictly for user to click "Done Speaking"!
      if (combined.length > 0 && combined !== lastCaptionRef.current) {
        lastCaptionRef.current = combined
        lastVoiceAtRef.current = Date.now()
        setNoVoiceWarning(false)
        setSilenceSecLeft(null)
      }
    }

    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        clearNoVoiceTimer()
        setError('Microphone permission denied. Allow mic access in your browser bar.')
        setMicMuted(true)
        setStage('muted')
      }
    }

    rec.onend = () => {
      // Keep mic open continuously across pauses so the candidate is never cut off.
      // Only "Done Speaking" button submits the answer.
      if (!sendingRef.current && !finishedRef.current && !micMutedRef.current && stageRef.current === 'listening') {
        try {
          rec.start()
        } catch {
          // ignore transient restart errors
        }
      }
    }

    recognitionRef.current = rec
    try {
      rec.start()
      setStage('listening')
      setError('')
      armNoVoiceWatchdog()
    } catch {
      setStage('idle')
    }
  }

  const submitSpokenTurn = async (rawTranscript) => {
    const spoken = (rawTranscript || finalTranscriptRef.current + interimRef.current || '').trim()
    const currentQ = activeQuestionRef.current
    if (!spoken || !session?.sessionId || !currentQ || sendingRef.current || finishedRef.current) return

    sendingRef.current = true
    stopListening()
    if (ttsSupported) window.speechSynthesis.cancel()

    // Immediately show "AI is thinking..." state and scroll inner transcript down
    clearNoVoiceTimer()
    setNoVoiceWarning(false)
    setIntroRetryRequired(false)
    setStage('thinking')
    setLiveCaption('')
    setShowHint(false)
    finalTranscriptRef.current = ''
    interimRef.current = ''

    const durationSeconds = Math.max(2, Math.round((Date.now() - turnStartRef.current) / 1000))
    const userMsgId = `u-${Date.now()}`
    setMessages((prev) => [...prev, { id: userMsgId, from: 'user', text: spoken }])

    try {
      const res = await api.sendLiveInterviewTurn(session.sessionId, {
        questionId: currentQ.id,
        transcript: spoken,
        answerMode: 'VOICE',
        durationSeconds,
        maxTurns: MAX_TURNS,
      })

      setLatestEval(res.evaluation)
      if (res.knowledgeProfile) setKnowledgeProfile(res.knowledgeProfile)
      if (res.currentDifficulty) setCurrentDifficulty(res.currentDifficulty)
      if (typeof res.offTopicWarningCount === 'number') setOffTopicWarningCount(res.offTopicWarningCount)
      if (typeof res.rollingSummary === 'string' && res.rollingSummary.trim()) setRollingSummary(res.rollingSummary)
      setIntroRetryRequired(Boolean(res.introRetryRequired))
      if (typeof res.evaluation?.weightedScore === 'number' && !res.offTopic) {
        setEvalScores((prev) => [...prev, res.evaluation.weightedScore])
      }
      setTurnCount(res.turnNumber ?? turnCount)

      const isOffTopic = Boolean(res.offTopic)
      setMessages((prev) =>
        prev.map((m) => (m.id === userMsgId ? { ...m, evaluation: res.evaluation } : m))
      )

      const added = []
      const spokenParts = []

      if (res.aiReply) {
        added.push({
          id: `ai-reply-${Date.now()}`,
          from: 'ai-reply',
          offTopic: isOffTopic,
          text: res.aiReply,
        })
        spokenParts.push(res.aiReply)
      }
      if (res.explanationText) {
        added.push({
          id: `exp-${Date.now()}`,
          from: 'explanation',
          text: res.explanationText,
        })
        spokenParts.push(res.explanationText)
      }
      if (!res.completed && !isOffTopic && res.nextQuestion?.questionText) {
        setActiveQuestion(res.nextQuestion)
        added.push({
          id: `q-${res.nextQuestion.id}-${Date.now()}`,
          from: 'ai',
          questionId: res.nextQuestion.id,
          questionNumber: res.nextQuestion.questionNumber,
          topic: res.nextQuestion.topic,
          difficulty: res.nextQuestion.difficulty,
          questionType: res.nextQuestion.questionType,
          questionSource: res.nextQuestion.questionSource,
          text: res.nextQuestion.questionText,
        })
        spokenParts.push(res.nextQuestion.questionText)
      }

      if (added.length > 0) {
        setMessages((prev) => [...prev, ...added])
      }

      sendingRef.current = false
      const speechText = spokenParts.join(' ')

      if (res.completed && res.report) {
        setFinalReport(res.report)
        speakAndThenListen(speechText || 'Great job completing the interview. Your report is ready.', false, false)
      } else {
        speakAndThenListen(speechText, isOffTopic, true)
      }
    } catch (err) {
      sendingRef.current = false
      setError(err.message || 'Could not reach AI interviewer. Tap the mic to retry.')
      setStage('idle')
    }
  }

  const handleStartVoiceInterview = async () => {
    setError('')
    setStarted(true)
    setMicMuted(false)

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        stream.getTracks().forEach((t) => t.stop())
      } catch {
        setError('Microphone access was blocked. Allow mic access in your browser to speak.')
        setMicMuted(true)
      }
    }

    // Q1 from backend already opens with a warm, time-aware human greeting!
    speakAndThenListen(activeQuestion.questionText, false, true)
  }

  const handleToggleMic = () => {
    if (micMuted) {
      setMicMuted(false)
      if (stage !== 'speaking' && stage !== 'thinking' && stage !== 'redirect') {
        startListening()
      }
    } else {
      setMicMuted(true)
      stopListening()
      setLiveCaption('')
      if (stage === 'listening') setStage('muted')
    }
  }

  const handleRepeatQuestion = () => {
    if (!activeQuestion?.questionText || sendingRef.current) return
    speakAndThenListen(activeQuestion.questionText, false, true)
  }

  const handleSkipIntro = async () => {
    const currentQ = activeQuestionRef.current
    if (!session?.sessionId || !currentQ || sendingRef.current || finishedRef.current) return

    sendingRef.current = true
    stopListening()
    if (ttsSupported) window.speechSynthesis.cancel()
    clearNoVoiceTimer()
    setNoVoiceWarning(false)
    setIntroRetryRequired(false)
    setLiveCaption('')
    setShowHint(false)
    finalTranscriptRef.current = ''
    interimRef.current = ''
    setStage('thinking')

    try {
      const res = await api.sendLiveInterviewTurn(session.sessionId, {
        questionId: currentQ.id,
        skipIntro: true,
        answerMode: 'VOICE',
        maxTurns: MAX_TURNS,
      })

      if (res.knowledgeProfile) setKnowledgeProfile(res.knowledgeProfile)
      if (res.currentDifficulty) setCurrentDifficulty(res.currentDifficulty)
      if (typeof res.offTopicWarningCount === 'number') setOffTopicWarningCount(res.offTopicWarningCount)
      if (typeof res.rollingSummary === 'string' && res.rollingSummary.trim()) setRollingSummary(res.rollingSummary)

      const added = []
      const spokenParts = []
      if (res.aiReply) {
        added.push({
          id: `skip-reply-${Date.now()}`,
          from: 'ai-reply',
          offTopic: false,
          text: res.aiReply,
        })
        spokenParts.push(res.aiReply)
      }
      if (res.nextQuestion?.questionText) {
        setActiveQuestion(res.nextQuestion)
        added.push({
          id: `q-${res.nextQuestion.id}-${Date.now()}`,
          from: 'ai',
          questionId: res.nextQuestion.id,
          questionNumber: res.nextQuestion.questionNumber,
          topic: res.nextQuestion.topic,
          difficulty: res.nextQuestion.difficulty,
          questionType: res.nextQuestion.questionType,
          questionSource: res.nextQuestion.questionSource,
          text: res.nextQuestion.questionText,
        })
        spokenParts.push(res.nextQuestion.questionText)
      }
      if (added.length > 0) setMessages((prev) => [...prev, ...added])

      sendingRef.current = false
      speakAndThenListen(spokenParts.join(' '), false, true)
    } catch (err) {
      sendingRef.current = false
      setError(err.message || 'Could not skip introduction. Please try again.')
      setStage('idle')
    }
  }

  const handleFinishEarly = async () => {
    if (!session?.sessionId) return
    cleanupAudio()
    setFinishing(true)
    setError('')
    try {
      const rep = await api.completeInterviewSession(session.sessionId)
      setFinalReport(rep)
    } catch (err) {
      setError(err.message || 'Failed to generate final report.')
    } finally {
      setFinishing(false)
    }
  }

  const downloadReport = (report) => {
    const payload = {
      session: {
        id: session.sessionId,
        company: session.company,
        jobRole: session.jobRole,
        mode: session.sessionMode,
        type: session.interviewType,
        topic: session.topic,
      },
      report,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `intervexa-report-${session.sessionId}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const formatTimer = (total) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
  const avgScore = evalScores.length > 0 ? Math.round(evalScores.reduce((a, b) => a + b, 0) / evalScores.length) : null

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
          <p className="text-xs text-slate-400">Connecting to your live voice interviewer...</p>
        </div>
      </div>
    )
  }

  if (!session || !activeQuestion) {
    return (
      <div className="card mx-auto mt-10 max-w-xl rounded-3xl p-8 text-center space-y-4">
        <AlertCircle size={32} className="mx-auto text-amber-400" />
        <h1 className="text-xl font-black text-white">No Active Interview Session</h1>
        <p className="text-xs text-slate-400">{error || 'Configure your role, company, and mode to launch a live voice interview.'}</p>
        <Link to="/mock-interview" className="btn-grad keep-white inline-block rounded-xl px-6 py-2.5 text-xs font-bold">
          Go to Interview Setup
        </Link>
      </div>
    )
  }

  // =========================================================================
  // FINAL DETAILED INTERVIEW PERFORMANCE REPORT (All 13 requested items)
  // =========================================================================
  if (finalReport) {
    return (
      <div className="mx-auto max-w-5xl space-y-5 pb-10">
        <div className="card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-purple-500/15 pb-5">
            <div className="flex items-center gap-3.5">
              <span className="icon-tile grid h-12 w-12 place-items-center rounded-2xl">
                <Trophy size={24} className="text-white" />
              </span>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                  Final Performance Report • {session.sessionMode === 'ASSESSMENT' ? 'Assessment' : 'Learning'} Mode
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-white">
                  {session.company} — {session.jobRole || session.topic}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Overall Score</span>
                <span className="font-mono text-3xl font-black text-emerald-500">{finalReport.overallScore}%</span>
              </div>
              <button
                type="button"
                onClick={() => downloadReport(finalReport)}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <Download size={14} />
                <span>Download</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Technical', val: finalReport.technicalScore, cls: 'text-purple-500' },
              { label: 'Coding (DB)', val: finalReport.codingScore, cls: 'text-sky-500' },
              { label: 'Problem Solving', val: finalReport.problemSolvingScore, cls: 'text-indigo-400' },
              { label: 'Communication', val: finalReport.communicationScore, cls: 'text-emerald-500' },
              { label: 'Company Readiness', val: finalReport.companyReadinessScore, cls: 'text-amber-500' },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-3.5 text-center">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">{s.label}</span>
                <span className={`font-mono text-2xl font-black ${s.cls}`}>{s.val ?? 0}%</span>
              </div>
            ))}
          </div>

          {finalReport.readinessExplanation && (
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs text-slate-300 leading-relaxed">
              <strong className="text-amber-500">Readiness Evidence: </strong>{finalReport.readinessExplanation}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-1.5">
              <h3 className="text-xs font-bold text-emerald-500">Strengths ({finalReport.correctCount ?? 0} correct)</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{finalReport.strengths}</p>
            </div>
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4 space-y-1.5">
              <h3 className="text-xs font-bold text-amber-500">Weaknesses / Unanswered ({finalReport.incorrectOrUnansweredCount ?? 0})</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{finalReport.weaknesses}</p>
            </div>
            <div className="rounded-2xl border border-purple-500/25 bg-purple-500/5 p-4 space-y-1.5">
              <h3 className="text-xs font-bold text-purple-500">Recommended Study Plan</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{finalReport.recommendations}</p>
            </div>
          </div>

          {Array.isArray(finalReport.questionBreakdown) && finalReport.questionBreakdown.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <h2 className="text-sm font-bold text-white">Question-Wise Evaluation</h2>
              {finalReport.questionBreakdown.map((qb, i) => {
                const cm = CLS_META[qb.classification] || CLS_META.PARTIALLY_CORRECT
                return (
                  <div key={i} className="rounded-2xl border border-purple-500/15 bg-purple-500/5 p-4 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white">Q{qb.questionNumber}: {qb.topic}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${cm.cls}`}>{cm.label}</span>
                      </div>
                      <span className="font-mono font-bold text-white">
                        {qb.weightedScore != null ? `${qb.weightedScore}%` : 'Unscored'}
                      </span>
                    </div>
                    <p className="text-slate-300 font-medium">{qb.questionText}</p>
                    <p className="text-slate-400 italic">Your spoken answer: &ldquo;{qb.answer}&rdquo;</p>
                    <p className="text-slate-300">{qb.feedback}</p>
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <Link to="/interview-history" className="btn-ghost rounded-xl px-5 py-2.5 text-xs font-semibold">
              View All History
            </Link>
            <Link to="/mock-interview" className="btn-grad keep-white rounded-xl px-5 py-2.5 text-xs font-bold">
              Start New Interview
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const isLearning = session.sessionMode !== 'ASSESSMENT'
  const clsMeta = latestEval?.responseClassification ? CLS_META[latestEval.responseClassification] || CLS_META.PARTIALLY_CORRECT : null
  const activeWeights = latestEval?.weightsUsed || { correctness: 0.4, conceptual: 0.25, relevance: 0.2, clarity: 0.15 }

  const orbState = {
    speaking: {
      label: 'AI Interviewer Speaking...',
      ring: 'border-purple-500 shadow-[0_0_45px_rgba(124,58,237,0.5)] scale-105',
      badge: 'bg-purple-500/15 text-purple-500 border-purple-500/30',
      icon: Volume2,
    },
    listening: {
      label: 'Listening — Speak Your Answer',
      ring: 'border-emerald-500 shadow-[0_0_45px_rgba(16,185,129,0.5)] animate-pulse',
      badge: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
      icon: Mic,
    },
    thinking: {
      label: 'AI is thinking...',
      ring: 'border-indigo-500 shadow-[0_0_45px_rgba(99,102,241,0.5)] animate-pulse',
      badge: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
      icon: Sparkles,
    },
    redirect: {
      label: 'Off-Topic — Please Stay Focused',
      ring: 'border-amber-500 shadow-[0_0_45px_rgba(245,158,11,0.5)] scale-105',
      badge: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
      icon: AlertTriangle,
    },
    muted: {
      label: 'Microphone Muted',
      ring: 'border-rose-500/50',
      badge: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
      icon: MicOff,
    },
    idle: {
      label: 'Ready — Tap Unmute to Speak',
      ring: 'border-purple-500/35',
      badge: 'bg-purple-500/10 text-slate-400 border-purple-500/20',
      icon: Bot,
    },
  }[stage] || {
    label: 'Ready',
    ring: 'border-purple-500/35',
    badge: 'bg-purple-500/10 text-slate-400 border-purple-500/20',
    icon: Bot,
  }
  const OrbIcon = orbState.icon

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:h-[calc(100vh-110px)] lg:min-h-[600px] pb-6 lg:pb-0">
      {/* ================================================================= */}
      {/* LEFT SIDE — VOICE-ONLY LIVE INTERVIEW + REFERENCE TRANSCRIPT      */}
      {/* ================================================================= */}
      <section className="card flex min-h-[72dvh] lg:min-h-0 flex-col overflow-hidden rounded-3xl lg:col-span-8">
        {/* Sticky Panel Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-purple-500/15 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                cleanupAudio()
                nav('/mock-interview')
              }}
              className="text-slate-400 hover:text-purple-500 transition-colors"
              title="Back to Setup"
            >
              <ArrowLeft size={17} />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                  <Radio size={9} className="animate-pulse" />
                  <span>VOICE Q{Math.min(turnCount + 1, MAX_TURNS)}/{MAX_TURNS}</span>
                </span>
                <h1 className="truncate text-sm font-black text-white">{session.company} • {session.jobRole || session.interviewType}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                <span className="inline-flex items-center gap-1 font-semibold text-purple-500">
                  {isLearning ? <GraduationCap size={11} /> : <ClipboardCheck size={11} />}
                  {isLearning ? 'Learning Mode' : 'Assessment Mode'}
                </span>
                <span>•</span>
                <span>Level: <strong className="text-slate-200">{currentDifficulty}</strong></span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 font-mono"><Clock size={10} />{formatTimer(elapsedSec)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleFinishEarly}
            disabled={finishing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-500 hover:bg-rose-500/20 disabled:opacity-50"
          >
            <PhoneOff size={13} />
            <span>{finishing ? 'Scoring...' : 'End & Report'}</span>
          </button>
        </div>

        {/* Pre-Start Audio/Mic Unlock Gate */}
        {!started ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center gap-4">
            <div className="relative grid h-36 w-36 place-items-center rounded-full border-2 border-purple-500/40 bg-gradient-to-br from-purple-600/20 via-indigo-600/15 to-blue-600/20 shadow-2xl shadow-purple-500/25">
              <Robot size={126} className="drop-shadow-[0_0_20px_rgba(124,58,237,0.45)] animate-bounce [animation-duration:3s]" />
              <span className="absolute -bottom-1 right-2 grid h-9 w-9 place-items-center rounded-full border-2 border-purple-400/50 bg-purple-600 text-white shadow-lg">
                <Mic size={16} />
              </span>
            </div>
            <div className="space-y-2 max-w-md">
              <h2 className="text-2xl font-black text-white">Ready for Your Live Voice Interview</h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Pure speech-to-speech interview — the AI speaks aloud and listens automatically through your mic.
                Text is shown only for reference.
              </p>
              {session.resumeTailored && (
                <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-500">
                  <CheckCircle2 size={12} />
                  <span>Tailored from Resume{session.resumeFileName ? `: ${session.resumeFileName}` : ''}</span>
                </div>
              )}
              {!session.resumeTailored && session.continuedFromSession && (
                <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-1 text-[11px] font-semibold text-purple-500">
                  <History size={12} />
                  <span>Continuing from: {session.continuedFromSession}</span>
                </div>
              )}
              {!speechSupported && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-500">
                  Please use Google Chrome or Microsoft Edge for Web Speech voice interviews.
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleStartVoiceInterview}
              disabled={!speechSupported}
              className="btn-grad keep-white inline-flex items-center gap-2.5 rounded-2xl px-8 py-3.5 text-sm font-bold shadow-xl disabled:opacity-50"
            >
              <Mic size={18} />
              <span>Start Live Voice Interview</span>
            </button>
          </div>
        ) : (
          <>
            {/* Prominent Centered Live Voice Stage with Large AI Robot Sticker */}
            <div className="shrink-0 border-b border-purple-500/15 px-3 sm:px-5 py-3 flex flex-col items-center gap-2 text-center max-h-[45%] overflow-y-auto">
              <div className={`relative grid h-24 w-24 sm:h-32 sm:w-32 lg:h-36 lg:w-36 shrink-0 place-items-center rounded-full border-4 bg-gradient-to-br from-purple-600/20 via-indigo-600/15 to-blue-600/20 transition-all duration-300 ${orbState.ring}`}>
                <Robot
                  size={84}
                  className={
                    stage === 'speaking'
                      ? 'sm:w-[116px] sm:h-[116px] drop-shadow-[0_0_24px_rgba(168,85,247,0.85)] animate-bounce [animation-duration:1.4s]'
                      : stage === 'thinking'
                      ? 'sm:w-[116px] sm:h-[116px] drop-shadow-[0_0_22px_rgba(99,102,241,0.8)] opacity-90'
                      : stage === 'listening'
                      ? 'sm:w-[116px] sm:h-[116px] drop-shadow-[0_0_22px_rgba(16,185,129,0.75)]'
                      : stage === 'redirect'
                      ? 'sm:w-[116px] sm:h-[116px] drop-shadow-[0_0_22px_rgba(245,158,11,0.85)]'
                      : 'sm:w-[116px] sm:h-[116px] opacity-85'
                  }
                />
                <span className={`absolute bottom-0 right-1 grid h-8 w-8 place-items-center rounded-full border-2 shadow-lg bg-slate-900/95 ${
                  stage === 'redirect' ? 'border-amber-500 text-amber-500'
                    : stage === 'listening' ? 'border-emerald-500 text-emerald-500'
                    : stage === 'thinking' ? 'border-indigo-500 text-indigo-400'
                    : stage === 'muted' ? 'border-rose-500 text-rose-500'
                    : 'border-purple-500 text-purple-400'
                }`}>
                  <OrbIcon size={16} className={stage === 'thinking' ? 'animate-spin' : ''} />
                </span>
              </div>

              <div className="w-full max-w-2xl space-y-1.5">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-bold ${orbState.badge}`}>
                    <span>{orbState.label}</span>
                  </span>
                  {session.resumeTailored && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                      Resume-Based
                    </span>
                  )}
                  {stage === 'listening' && silenceSecLeft !== null && !liveCaption && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-amber-500">
                      Auto-repeat in {silenceSecLeft}s
                    </span>
                  )}
                </div>

                {noVoiceWarning && (
                  <p className="text-[11px] font-semibold text-amber-500">
                    Not getting your voice — check your mic and I&apos;ve repeated the question.
                  </p>
                )}

                {/* FULL untruncated spoken AI text — never clipped! */}
                <p className="text-xs sm:text-sm font-bold text-white leading-relaxed whitespace-pre-line">
                  {stage === 'thinking'
                    ? 'AI is thinking about your answer and preparing the next response...'
                    : (currentAiSubtitle || activeQuestion.questionText)}
                </p>
              </div>
            </div>

            {/* Reference-Only Scrollable Transcript (ONLY this container scrolls!) */}
            <div
              ref={transcriptBoxRef}
              className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-5 space-y-3.5"
            >
              <div className="text-center">
                <span className="rounded-full border border-purple-500/15 bg-purple-500/5 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Live Transcript — Reference Only
                </span>
              </div>

              {messages.map((m) => {
                if (m.from === 'explanation') {
                  return (
                    <div key={m.id} className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-xs leading-relaxed text-slate-200 flex items-start gap-2.5">
                      <BookOpen size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-500 mb-0.5">
                          Simple Explanation &amp; Example
                        </span>
                        <span>{m.text}</span>
                      </div>
                    </div>
                  )
                }

                if (m.from === 'ai-reply') {
                  return (
                    <div key={m.id} className="flex items-start gap-2.5 max-w-[90%]">
                      <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl border ${m.offTopic ? 'bg-amber-500/15 border-amber-500/30 text-amber-500' : 'bg-purple-500/15 border-purple-500/30 text-purple-500'}`}>
                        {m.offTopic ? <AlertTriangle size={14} /> : <Bot size={14} />}
                      </span>
                      <div
                        className={`rounded-2xl rounded-tl-sm border px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${m.offTopic ? 'border-amber-500/35 bg-amber-500/10 text-amber-500' : ''}`}
                        style={!m.offTopic ? { background: 'var(--ai-msg-bg)', borderColor: 'var(--ai-msg-border)', color: 'var(--ai-msg-text)' } : {}}
                      >
                        {m.text}
                      </div>
                    </div>
                  )
                }

                const isAi = m.from === 'ai'
                const cm = m.evaluation?.responseClassification ? CLS_META[m.evaluation.responseClassification] : null
                return (
                  <div key={m.id} className={`flex flex-col ${isAi ? 'items-start' : 'items-end'}`}>
                    <div className={`flex max-w-[90%] gap-2.5 ${isAi ? 'flex-row' : 'flex-row-reverse'}`}>
                      <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border ${isAi ? 'bg-purple-500/15 border-purple-500/30 text-purple-500' : 'bg-indigo-500/20 border-indigo-500/30 text-indigo-400'}`}>
                        {isAi ? <Bot size={15} /> : <User size={15} />}
                      </span>
                      <div className="space-y-1 min-w-0">
                        {isAi && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-500">{m.topic}</span>
                            {m.difficulty && <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-400">{m.difficulty}</span>}
                            {m.questionSource && (
                              <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-[9px] font-semibold text-indigo-400">
                                {SOURCE_LABELS[m.questionSource] || m.questionSource}
                              </span>
                            )}
                          </div>
                        )}
                        <div
                          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${isAi ? 'rounded-tl-sm border font-semibold' : 'btn-grad keep-white rounded-tr-sm shadow'}`}
                          style={
                            isAi
                              ? { background: 'var(--ai-msg-bg)', borderColor: 'var(--ai-msg-border)', color: 'var(--ai-msg-text)' }
                              : { color: '#ffffff' }
                          }
                        >
                          {m.text}
                        </div>
                        {!isAi && cm && (
                          <div className="flex flex-wrap items-center justify-end gap-1.5 text-[10px]">
                            <span className={`rounded-full border px-2 py-0.5 font-bold ${cm.cls}`}>{cm.label}</span>
                            {m.evaluation.weightedScore != null && (
                              <span className="font-mono font-bold text-slate-300">{Math.round(m.evaluation.weightedScore)}%</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}

              {/* Dedicated AI Is Thinking Bubble */}
              {stage === 'thinking' && (
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-xl border border-indigo-500/35 bg-indigo-500/15 text-indigo-400">
                    <Sparkles size={15} className="animate-spin" />
                  </span>
                  <div className="rounded-2xl rounded-tl-sm border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-xs font-semibold text-indigo-400 flex items-center gap-2">
                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" />
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.15s]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.3s]" />
                    </span>
                    <span>AI is thinking...</span>
                  </div>
                </div>
              )}

              {showHint && activeQuestion.hintText && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-500 flex items-start gap-2">
                  <Lightbulb size={15} className="shrink-0 mt-0.5" />
                  <span><strong>Hint:</strong> {activeQuestion.hintText}</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-500">
                  <AlertCircle size={14} />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Smart Intro Gate Banner: Repeat Intro / Skip Intro */}
            {introRetryRequired && (
              <div className="shrink-0 border-t border-amber-500/35 bg-amber-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs text-amber-500 font-semibold min-w-0">
                  <AlertTriangle size={15} className="shrink-0" />
                  <span>That wasn&apos;t an appropriate introduction. Repeat your intro or skip straight to technical questions.</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRepeatQuestion}
                    disabled={stage === 'thinking'}
                    className="btn-ghost inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 px-3.5 py-1.5 text-[11px] font-bold text-amber-500 disabled:opacity-50"
                  >
                    <RotateCcw size={13} />
                    <span>Repeat Intro</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipIntro}
                    disabled={stage === 'thinking'}
                    className="btn-grad keep-white inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-bold disabled:opacity-50"
                    style={{ color: '#ffffff' }}
                  >
                    <CheckCircle2 size={13} />
                    <span>Skip Intro</span>
                  </button>
                </div>
              </div>
            )}

            {/* Off-Topic Warning Banner (unrelated questions / chatter) */}
            {!introRetryRequired && offTopicWarningCount > 0 && latestEval?.responseClassification === 'OFF_TOPIC' && (
              <div className="shrink-0 border-t border-rose-500/35 bg-rose-500/10 px-4 py-2 flex items-center justify-center gap-2 text-xs font-semibold text-rose-500">
                <AlertTriangle size={14} className="shrink-0" />
                <span>
                  Warning {offTopicWarningCount}/3 — Please stop unrelated questions and stay focused on the interview.
                </span>
              </div>
            )}

            {/* Pinned Live Spoken Caption — ALWAYS visible right above controls (NO scrolling needed!) */}
            {(stage === 'listening' || liveCaption) && (
              <div
                className="shrink-0 border-t border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 max-h-24 overflow-y-auto"
              >
                <div className="flex items-start gap-2 text-xs">
                  <Mic size={14} className="mt-0.5 shrink-0 text-emerald-500 animate-pulse" />
                  <div className="min-w-0 flex-1">
                    <span className="mr-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                      Your Live Voice:
                    </span>
                    <span className={liveCaption ? 'text-white font-medium leading-relaxed' : 'italic text-slate-400'}>
                      {liveCaption || 'Listening… start speaking and tap "Done Speaking" when finished.'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Sticky Voice-Only Controls Bar (ZERO text input!) */}
            <div
              className="shrink-0 border-t border-purple-500/15 px-4 py-3.5 flex flex-wrap items-center justify-center gap-2.5"
              style={{ background: 'var(--card-bg)' }}
            >
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={stage === 'thinking'}
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold border transition-all disabled:opacity-50 ${
                  micMuted
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-500'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                }`}
              >
                {micMuted ? <MicOff size={16} /> : <Mic size={16} />}
                <span>{micMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
              </button>

              {liveCaption.trim().length > 0 && stage !== 'thinking' && (
                <button
                  type="button"
                  onClick={() => submitSpokenTurn(liveCaption)}
                  className="btn-grad keep-white inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold shadow-lg"
                >
                  <CheckCircle2 size={15} />
                  <span>Done Speaking</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleRepeatQuestion}
                disabled={stage === 'thinking'}
                className="btn-ghost inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
              >
                <RotateCcw size={14} />
                <span>Repeat</span>
              </button>

              {isLearning && (
                <>
                  <button
                    type="button"
                    onClick={() => submitSpokenTurn("I don't know this topic yet. Please explain it simply and ask something easier.")}
                    disabled={stage === 'thinking'}
                    className="btn-ghost rounded-2xl px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
                  >
                    I don&apos;t know
                  </button>
                  {activeQuestion.hintText && (
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="btn-ghost inline-flex items-center gap-1 rounded-2xl px-3.5 py-2.5 text-xs font-semibold"
                    >
                      <Lightbulb size={13} className="text-amber-500" />
                      <span>Hint</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </section>

      {/* ================================================================= */}
      {/* RIGHT SIDE — AI INTERVIEW INSIGHTS (Smaller: 4 cols)              */}
      {/* ================================================================= */}
      <aside className="flex min-h-0 flex-col gap-3 overflow-y-auto lg:col-span-4">
        <div className="card rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-purple-500 flex items-center gap-1.5">
              <Sparkles size={13} />
              <span>AI Interview Insights</span>
            </h2>
            <span className="font-mono text-xs font-bold text-slate-400">
              {avgScore != null ? `${avgScore}% Avg` : 'No scores yet'}
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-purple-500/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.round((turnCount / MAX_TURNS) * 100))}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>{turnCount} of {MAX_TURNS} evaluated</span>
            <span>Difficulty: <strong className="text-white">{currentDifficulty}</strong></span>
          </div>
        </div>

        <div className="card rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white">Latest Evaluation</span>
            {clsMeta && <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${clsMeta.cls}`}>{clsMeta.label}</span>}
          </div>

          {!latestEval ? (
            <p className="text-[11px] text-slate-400">
              Speak your first answer to see weighted rubric scores, feedback, and detected knowledge gaps.
            </p>
          ) : (
            <>
              <div className="space-y-2 text-[11px]">
                {[
                  { label: `Correctness (${Math.round((activeWeights.correctness ?? 0.4) * 100)}%)`, val: latestEval.correctnessScore, color: 'bg-purple-500' },
                  { label: `Conceptual (${Math.round((activeWeights.conceptual ?? 0.25) * 100)}%)`, val: latestEval.conceptualScore, color: 'bg-indigo-500' },
                  { label: `Relevance (${Math.round((activeWeights.relevance ?? 0.2) * 100)}%)`, val: latestEval.relevanceScore, color: 'bg-sky-500' },
                  { label: `Clarity (${Math.round((activeWeights.clarity ?? 0.15) * 100)}%)`, val: latestEval.clarityScore, color: 'bg-emerald-500' },
                ].map((m) => (
                  <div key={m.label} className="space-y-1">
                    <div className="flex justify-between text-slate-300">
                      <span>{m.label}</span>
                      <span className="font-mono font-bold text-white">{m.val != null ? `${Math.round(m.val)}%` : '—'}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div className={`h-full rounded-full ${m.color}`} style={{ width: `${m.val != null ? Math.min(100, m.val) : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {latestEval.feedback && (
                <div className="rounded-xl border border-purple-500/15 bg-purple-500/5 p-2.5 text-[11px] text-slate-300 leading-relaxed">
                  <strong className="text-purple-500 block mb-0.5">Feedback</strong>
                  {latestEval.feedback}
                </div>
              )}

              {latestEval.detectedGaps && latestEval.detectedGaps !== 'None' && (
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-2.5 text-[11px] text-amber-500">
                  <strong className="block mb-0.5">Detected Gap</strong>
                  {latestEval.detectedGaps}
                </div>
              )}
            </>
          )}
        </div>

        <div className="card rounded-3xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
            <Target size={13} className="text-purple-500" />
            <span>Knowledge Profile</span>
          </h3>

          <div className="space-y-2.5 text-[10px]">
            <div>
              <span className="font-bold uppercase tracking-wider text-emerald-500 block mb-1">Mastered / Known</span>
              <div className="flex flex-wrap gap-1">
                {[...(knowledgeProfile.masteredConcepts || []), ...(knowledgeProfile.knownConcepts || [])]
                  .filter((v, i, a) => a.indexOf(v) === i)
                  .slice(0, 8)
                  .map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-500">
                      <CheckCircle2 size={10} />{s}
                    </span>
                  ))}
                {!knowledgeProfile.knownConcepts?.length && !knowledgeProfile.masteredConcepts?.length && (
                  <span className="text-slate-400">Building as you answer...</span>
                )}
              </div>
            </div>

            <div>
              <span className="font-bold uppercase tracking-wider text-amber-500 block mb-1">Weak / Revise</span>
              <div className="flex flex-wrap gap-1">
                {(knowledgeProfile.weakConcepts || []).map((s) => (
                  <span key={s} className="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-500">{s}</span>
                ))}
                {!knowledgeProfile.weakConcepts?.length && <span className="text-slate-400">None yet</span>}
              </div>
            </div>

            <div>
              <span className="font-bold uppercase tracking-wider text-rose-400 block mb-1">Unknown Gaps</span>
              <div className="flex flex-wrap gap-1">
                {(knowledgeProfile.unknownConcepts || []).map((s) => (
                  <span key={s} className="rounded-full bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-400">{s}</span>
                ))}
                {!knowledgeProfile.unknownConcepts?.length && <span className="text-slate-400">None yet</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="card rounded-3xl p-4 space-y-2 text-[11px]">
          <span className="font-bold text-white block">Skills Being Assessed ({session.company})</span>
          <div className="flex flex-wrap gap-1">
            {(session.companyPrep?.coreTopics || [session.interviewType]).map((t) => (
              <span key={t} className="rounded-full border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-500">
                {t}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed pt-1">
            Practice readiness reflects observed session evidence only — not actual hiring probability.
          </p>
        </div>

        {/* Live Rolling Session Summary persisted in MySQL (overwritten each turn) */}
        <div className="card rounded-3xl p-4 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <History size={13} className="text-indigo-400" />
              <span>Session Memory (DB)</span>
            </span>
            {offTopicWarningCount > 0 && (
              <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[9px] font-bold text-rose-500">
                Warnings: {offTopicWarningCount}/3
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {rollingSummary || 'Session summary updates automatically after every valid answer and carries forward into the next question.'}
          </p>
          <p className="text-[9px] text-slate-500">
            Stored in MySQL • Powered by Ollama <strong className="text-emerald-500">qwen3:4b</strong>
          </p>
        </div>
      </aside>
    </div>
  )
}
