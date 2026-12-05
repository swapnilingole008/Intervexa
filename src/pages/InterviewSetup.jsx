import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Home, Video, Save, Play, ArrowRight, CheckCircle2 } from 'lucide-react'
import ResumeUpload from '../components/ResumeUpload.jsx'
import InterviewTypeSelector from '../components/InterviewTypeSelector.jsx'
import ExperienceSelector from '../components/ExperienceSelector.jsx'
import DifficultySelector from '../components/DifficultySelector.jsx'
import CompanySelector from '../components/CompanySelector.jsx'
import { api } from '../data/api.js'

export default function InterviewSetup() {
  const nav = useNavigate()
  const [resume, setResume] = useState(null)
  const [resumeInfo, setResumeInfo] = useState(null)
  const [type, setType] = useState('Technical')
  const [experience, setExperience] = useState('Fresher')
  const [difficulty, setDifficulty] = useState('Medium')
  const [company, setCompany] = useState('Google')
  const [starting, setStarting] = useState(false)
  const [toast, setToast] = useState('')

  const config = {
    type,
    experience,
    difficulty,
    company,
    resumeName: resume?.name ?? null,
    resumeAnalysis: resumeInfo?.analysis ?? null,
  }

  const handleResumeChange = async (file) => {
    setResume(file)
    if (file) {
      try {
        const res = await api.uploadResume(file)
        setResumeInfo(res)
        setToast(`Resume hashed & analyzed (Score: ${res.analysis?.score}%)`)
        setTimeout(() => setToast(''), 3500)
      } catch (err) {
        setToast(err.message || 'Resume upload failed')
        setTimeout(() => setToast(''), 3500)
      }
    } else {
      setResumeInfo(null)
    }
  }

  const saveTemplate = () => {
    localStorage.setItem('iv-interview-template', JSON.stringify(config))
    setToast('Preferences saved')
    setTimeout(() => setToast(''), 3000)
  }

  const start = async () => {
    setStarting(true)
    try {
      const session = await api.startInterview({ type, experience, difficulty, company })
      nav('/mock-interview/session', { state: { config, session } })
    } catch (err) {
      setToast(err.message || 'Failed to start interview session')
      setTimeout(() => setToast(''), 3500)
    } finally {
      setStarting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-10">
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-400">
        <Link to="/dashboard" aria-label="Home" className="flex items-center gap-1 hover:text-purple-600 transition-colors">
          <Home size={15} />
          <span>Dashboard</span>
        </Link>
        <span>/</span>
        <span className="text-purple-600 font-semibold">Mock Interview Setup</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="icon-tile grid h-12 w-12 place-items-center rounded-2xl">
            <Video size={24} className="text-white" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Interview Setup
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              Configure parameters to tailor your AI interviewer and evaluation criteria
            </p>
          </div>
        </div>

        <button
          onClick={saveTemplate}
          className="btn-ghost group flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
        >
          <Save size={16} className="text-amber-500 transition-transform group-hover:scale-110" />
          <span>Save Preferences</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ResumeUpload file={resume} onChange={handleResumeChange} />
        </div>
        <div className="lg:col-span-7">
          <InterviewTypeSelector value={type} onChange={setType} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ExperienceSelector value={experience} onChange={setExperience} />
        </div>
        <div className="lg:col-span-6">
          <DifficultySelector value={difficulty} onChange={setDifficulty} />
        </div>
      </div>

      <section className="card card-hover relative flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center">
        <div className="flex-1">
          <CompanySelector value={company} onChange={setCompany} />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 lg:pl-6 lg:border-l lg:border-purple-500/10">
          <div className="hidden xl:flex flex-col text-right">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Configured Mock
            </span>
            <span className="text-xs font-semibold text-purple-600">
              {type} • {company} • {difficulty}
            </span>
          </div>

          <button
            onClick={start}
            disabled={starting}
            className="btn-grad group flex items-center justify-center gap-3 rounded-xl px-7 py-3.5 text-sm font-bold text-white shadow-xl hover:shadow-[0_0_28px_rgba(124,77,255,0.6)] disabled:opacity-60"
          >
            <Play size={18} className="fill-white transition-transform group-hover:scale-110" />
            <span>{starting ? 'Starting Session...' : 'Launch Interview'}</span>
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-900/90 px-5 py-2.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-md"
        >
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
