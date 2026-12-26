import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Home, Video, Play, ArrowRight, CheckCircle2, Briefcase, Code2, Loader2, FileCheck2, FolderKanban, X, ChevronDown } from 'lucide-react'
import ResumeUpload from '../components/ResumeUpload.jsx'
import InterviewTypeSelector from '../components/InterviewTypeSelector.jsx'
import ExperienceSelector from '../components/ExperienceSelector.jsx'
import DifficultySelector from '../components/DifficultySelector.jsx'
import CompanySelector from '../components/CompanySelector.jsx'
import { api } from '../data/api.js'

const IT_JOB_ROLES = [
  'Software Engineer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Java Developer',
  'Python Developer',
  'React Developer',
  'Node.js Developer',
  'Data Scientist',
  'Machine Learning Engineer',
  'AI / GenAI Engineer',
  'Data Engineer',
  'DevOps Engineer',
  'Cloud Engineer',
  'Site Reliability Engineer (SRE)',
  'Cybersecurity Analyst',
  'QA / Automation Engineer',
  'Android Developer',
  'iOS Developer',
  'Database Administrator (DBA)',
  'System Architect',
  'Business / Data Analyst',
]

const IT_TECHNOLOGIES = [
  'Java', 'Spring Boot', 'Python', 'Django', 'FastAPI', 'C', 'C++', 'C#', '.NET',
  'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue.js', 'Next.js', 'Node.js', 'Express.js',
  'HTML/CSS', 'Tailwind CSS', 'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis',
  'DSA', 'Arrays', 'Linked Lists', 'HashMap', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks',
  'REST APIs', 'GraphQL', 'System Design', 'Microservices', 'Docker', 'Kubernetes',
  'AWS', 'Azure', 'GCP', 'Git', 'CI/CD', 'Linux',
  'Machine Learning', 'Deep Learning', 'NLP', 'Generative AI', 'RAG', 'Pandas / NumPy', 'Data Analysis',
  'Selenium / Testing', 'Cybersecurity Basics',
]

export default function InterviewSetup() {
  const nav = useNavigate()
  const [resume, setResume] = useState(null)
  const [resumeInfo, setResumeInfo] = useState(null)
  const [resumeProcessing, setResumeProcessing] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const [type, setType] = useState('Technical')
  const [experience, setExperience] = useState('Fresher')
  const [difficulty, setDifficulty] = useState('Easy')
  const [company, setCompany] = useState('Google')
  const [sessionMode, setSessionMode] = useState('LEARNING')
  const [jobRole, setJobRole] = useState('Software Engineer')
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false)
  const [selectedTechs, setSelectedTechs] = useState(['Java', 'OOP', 'Arrays', 'Linked Lists', 'HashMap'])
  const [techDropdownOpen, setTechDropdownOpen] = useState(false)
  const [techSearch, setTechSearch] = useState('')
  const technologies = selectedTechs.join(', ')
  const [companyPrep, setCompanyPrep] = useState(null)
  const [starting, setStarting] = useState(false)
  const [toast, setToast] = useState('')

  const toggleTech = (tech) => {
    setSelectedTechs((prev) =>
      prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
    )
  }

  const filteredTechs = IT_TECHNOLOGIES.filter((t) =>
    t.toLowerCase().includes(techSearch.trim().toLowerCase())
  )

  useEffect(() => {
    api
      .getCompanyPrep(company)
      .then((res) => setCompanyPrep(res))
      .catch(() => setCompanyPrep(null))
  }, [company])

  const effectiveType = resumeInfo?.resumeId ? 'Resume-Based' : type
  const launchDisabled = starting || resumeProcessing || (Boolean(resume) && !resumeInfo?.resumeId)

  const config = {
    type: effectiveType,
    experience,
    difficulty,
    company,
    sessionMode,
    jobRole,
    technologies,
    resumeName: resume?.name ?? null,
    resumeAnalysis: resumeInfo?.analysis ?? null,
  }

  const handleResumeChange = async (file) => {
    setResume(file)
    setResumeError('')
    setResumeInfo(null)
    if (file) {
      setResumeProcessing(true)
      try {
        const res = await api.uploadResume(file)
        setResumeInfo(res)
        if (res.analysis?.extractedSkills) {
          const parsedList = String(res.analysis.extractedSkills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
          if (parsedList.length > 0) setSelectedTechs(parsedList)
        }
        setToast(`Resume parsed & analyzed (Score: ${res.analysis?.score}%)`)
        setTimeout(() => setToast(''), 3500)
      } catch (err) {
        const msg = err.message || 'Resume upload failed'
        setResumeError(msg)
        setToast(msg)
        setTimeout(() => setToast(''), 4000)
      } finally {
        setResumeProcessing(false)
      }
    } else {
      setResumeProcessing(false)
    }
  }

  const saveTemplate = () => {
    localStorage.setItem('iv-interview-template', JSON.stringify(config))
    setToast('Preferences saved')
    setTimeout(() => setToast(''), 3000)
  }

  const start = async () => {
    if (launchDisabled) return
    setStarting(true)
    try {
      const session = await api.startInterview({
        type: effectiveType,
        experience,
        difficulty,
        company,
        sessionMode,
        jobRole: jobRole.trim() || 'Software Engineer',
        technologies: technologies.trim(),
        resumeId: resumeInfo?.resumeId ?? null,
      })
      nav(`/mock-interview/session?sessionId=${session.sessionId}`, { state: { config, session } })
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
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={resume ? 'lg:col-span-5' : 'lg:col-span-5'}>
          <ResumeUpload
            file={resume}
            onChange={handleResumeChange}
            processing={resumeProcessing}
            parsed={Boolean(resumeInfo?.resumeId)}
            errorMsg={resumeError}
          />
        </div>
        <div className="lg:col-span-7">
          {!resume ? (
            <InterviewTypeSelector value={type} onChange={setType} />
          ) : (
            <section className="card card-hover flex h-full flex-col justify-between p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2.5 text-base font-bold text-white">
                    <span
                      className="grid h-9 w-9 place-items-center rounded-xl border"
                      style={{
                        background: 'var(--tile-bg)',
                        borderColor: 'var(--tile-border)',
                        color: 'var(--tile-text)',
                      }}
                    >
                      <FileCheck2 size={19} />
                    </span>
                    <span>Resume-Based Interview Active</span>
                  </h2>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    resumeProcessing
                      ? 'border-indigo-500/30 bg-indigo-500/15 text-indigo-400'
                      : resumeInfo?.resumeId
                      ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-500'
                      : 'border-rose-500/30 bg-rose-500/15 text-rose-500'
                  }`}>
                    {resumeProcessing ? 'Analyzing...' : resumeInfo?.resumeId ? 'Ready' : 'Retry Upload'}
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Interview type selection is hidden automatically because every question and follow-up will be tailored directly to your uploaded resume using local RAG retrieval (no previous session questions will bleed in).
                </p>

                {resumeProcessing ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-indigo-500/25 bg-indigo-500/10 p-4 text-xs font-medium text-indigo-400">
                    <Loader2 size={18} className="animate-spin shrink-0" />
                    <span>Reading your PDF/DOCX, indexing projects and skills into local resume context...</span>
                  </div>
                ) : resumeInfo?.analysis ? (
                  <div className="space-y-3">
                    {resumeInfo.analysis.extractedSkills && (
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Extracted Skills
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {resumeInfo.analysis.extractedSkills
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .slice(0, 10)
                            .map((skill) => (
                              <span
                                key={skill}
                                className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-500"
                              >
                                {skill}
                              </span>
                            ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(resumeInfo.analysis.projects) && resumeInfo.analysis.projects.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <FolderKanban size={12} />
                          <span>Projects Detected ({resumeInfo.analysis.projects.length})</span>
                        </span>
                        <ul className="space-y-1 text-xs text-slate-300">
                          {resumeInfo.analysis.projects.slice(0, 3).map((proj, idx) => (
                            <li key={idx} className="truncate rounded-xl border border-purple-500/15 bg-purple-500/5 px-3 py-1.5">
                              {proj}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3.5 text-xs text-rose-400">
                    {resumeError || 'Resume analysis failed. Remove the file or upload another PDF/DOCX to continue.'}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-purple-500/10 text-[11px] text-slate-400">
                <span>
                  {resumeInfo?.extractedChars ? `${resumeInfo.extractedChars} characters indexed` : 'Waiting for resume analysis'}
                </span>
                {resumeInfo?.analysis?.score != null && (
                  <span className="font-mono font-bold text-emerald-500">
                    Resume Score: {resumeInfo.analysis.score}%
                  </span>
                )}
              </div>
            </section>
          )}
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

      {/* Target Role & Technologies (Full-width rich IT Dropdowns — Assessment Mode removed!) */}
      <section className="card relative z-[60] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Briefcase size={18} className="text-purple-500" />
            <span>Target Role &amp; Technologies</span>
          </h2>
          <span className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-400">
            Adaptive AI Interview Mode
          </span>
        </div>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          {/* Job Role Custom Dropdown (clamped inside viewport on mobile, tablet & desktop!) */}
          <div className="space-y-1.5 lg:col-span-5 relative">
            <label className="flex h-5 items-center text-[11px] font-semibold text-slate-400">
              Target IT Job Role
            </label>
            <button
              type="button"
              onClick={() => {
                setRoleDropdownOpen((v) => !v)
                setTechDropdownOpen(false)
              }}
              className="flex h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-xs font-semibold outline-none focus:border-purple-400"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
            >
              <span className="truncate">{jobRole}</span>
              <ChevronDown size={15} className={`shrink-0 text-slate-400 transition-transform ${roleDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {roleDropdownOpen && (
              <div
                className="absolute left-0 right-0 z-[75] mt-1.5 max-h-56 overflow-y-auto rounded-2xl border p-1.5 shadow-[0_20px_50px_rgba(15,23,42,0.28)] space-y-0.5"
                style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
              >
                {IT_JOB_ROLES.map((r) => {
                  const selected = r === jobRole
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setJobRole(r)
                        setRoleDropdownOpen(false)
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'bg-purple-600 text-white keep-white'
                          : 'hover:bg-purple-500/10'
                      }`}
                      style={selected ? { color: '#ffffff' } : { color: 'var(--text-main)' }}
                    >
                      <span className="truncate">{r}</span>
                      {selected && <span className="text-[10px]">✓</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Searchable Multi-Select IT Technologies Dropdown */}
          <div className="space-y-1.5 lg:col-span-7 relative">
            <label className="flex h-5 items-center justify-between text-[11px] font-semibold text-slate-400">
              <span className="flex items-center gap-1">
                <Code2 size={12} />
                <span>Technologies &amp; Skills ({selectedTechs.length} selected)</span>
              </span>
              {selectedTechs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTechs([])}
                  className="text-[10px] font-semibold text-rose-400 hover:underline"
                >
                  Clear all
                </button>
              )}
            </label>

            <button
              type="button"
              onClick={() => {
                setTechDropdownOpen((v) => !v)
                setRoleDropdownOpen(false)
              }}
              className="flex h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-xs outline-none focus:border-purple-400"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
            >
              <span className="truncate">
                {selectedTechs.length > 0
                  ? selectedTechs.join(', ')
                  : 'Select IT technologies & skills...'}
              </span>
              <ChevronDown size={15} className={`shrink-0 text-slate-400 transition-transform ${techDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {techDropdownOpen && (
              <div
                className="absolute left-0 right-0 z-[70] mt-1.5 rounded-2xl border p-3.5 shadow-[0_20px_50px_rgba(15,23,42,0.28)] space-y-2.5"
                style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
              >
                <div className="flex items-center gap-2">
                  <input
                    value={techSearch}
                    onChange={(e) => setTechSearch(e.target.value)}
                    placeholder="Search technologies (e.g. Spring, React, AWS, ML)..."
                    className="flex-1 rounded-lg border px-3 py-1.5 text-xs outline-none focus:border-purple-400"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setTechDropdownOpen(false)}
                    className="rounded-lg border border-purple-500/30 bg-purple-500/15 px-3 py-1.5 text-[11px] font-bold text-purple-400 hover:bg-purple-500/25"
                  >
                    Done
                  </button>
                </div>
                <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
                  {filteredTechs.map((tech) => {
                    const active = selectedTechs.includes(tech)
                    return (
                      <button
                        key={tech}
                        type="button"
                        onClick={() => toggleTech(tech)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                          active
                            ? 'border-purple-500 bg-purple-600 text-white keep-white'
                            : 'border-purple-500/20 bg-purple-500/5 text-slate-300 hover:border-purple-400'
                        }`}
                        style={active ? { color: '#ffffff' } : {}}
                      >
                        {active ? '✓ ' : '+ '}{tech}
                      </button>
                    )
                  })}
                  {filteredTechs.length === 0 && (
                    <span className="text-[11px] text-slate-400 py-2">No matching technology found.</span>
                  )}
                </div>
              </div>
            )}

            {/* Selected chips preview */}
            {selectedTechs.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedTechs.slice(0, 10).map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1 rounded-full border border-purple-500/25 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-purple-400"
                  >
                    <span>{tech}</span>
                    <button type="button" onClick={() => toggleTech(tech)} className="hover:text-rose-400">
                      <X size={10} />
                    </button>
                  </span>
                ))}
                {selectedTechs.length > 10 && (
                  <span className="rounded-full bg-purple-500/10 px-2 py-0.5 text-[10px] text-slate-400">
                    +{selectedTechs.length - 10} more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {companyPrep?.coreTopics?.length > 0 && (
          <div className="pt-2 border-t border-purple-500/10 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {companyPrep.company} commonly reported focus:
              </span>
              {companyPrep.coreTopics.slice(0, 4).map((t) => (
                <span key={t} className="rounded-full border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-500">
                  {t}
                </span>
              ))}
            </div>
            <p className="text-[10px] text-slate-400">{companyPrep.sourceNote}</p>
          </div>
        )}
      </section>

      <section className="card relative z-10 flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center">
        <div className="flex-1">
          <CompanySelector value={company} onChange={setCompany} />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 lg:pl-6 lg:border-l lg:border-purple-500/10">
          <div className="hidden xl:flex flex-col text-right">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Configured Mock
            </span>
            <span className="text-xs font-semibold text-purple-600">
              {effectiveType} • {company} • {difficulty}
            </span>
          </div>

          <button
            onClick={start}
            disabled={launchDisabled}
            className="btn-grad keep-white group flex items-center justify-center gap-3 rounded-xl px-7 py-3.5 text-sm font-bold text-white shadow-xl hover:shadow-[0_0_28px_rgba(124,77,255,0.6)] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {resumeProcessing ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Play size={18} className="fill-white transition-transform group-hover:scale-110" />
            )}
            <span>
              {resumeProcessing
                ? 'Processing Resume...'
                : starting
                ? 'Starting Session...'
                : resume && !resumeInfo?.resumeId
                ? 'Fix Resume Upload'
                : 'Launch Interview'}
            </span>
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
