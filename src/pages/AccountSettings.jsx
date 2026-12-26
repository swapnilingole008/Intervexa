import { useState } from 'react'
import {
  Settings,
  Lock,
  CheckCircle2,
  AlertCircle,
  Volume2,
  Code2,
  Bell,
  GraduationCap,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { api } from '../data/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const SETTINGS_KEY = 'iv_user_settings'

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return {
    voiceAutoRead: true,
    defaultInterviewMode: 'LEARNING',
    defaultCodingLang: 'java',
    emailAlerts: true,
    showReferenceTranscript: true,
    noVoiceReminderSec: 30,
  }
}

export default function AccountSettings() {
  const { user } = useAuth()
  const [settings, setSettings] = useState(loadSettings)
  const [savedToast, setSavedToast] = useState('')

  // 2-step Change Password state (Step 1: verify current password, Step 2: enter new password)
  const [currentPassword, setCurrentPassword] = useState('')
  const [currentVerified, setCurrentVerified] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [updatingPwd, setUpdatingPwd] = useState(false)
  const [pwdError, setPwdError] = useState('')
  const [pwdSuccess, setPwdSuccess] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)

  const updateSetting = (key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value }
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
      return next
    })
    setSavedToast('Preference saved')
    setTimeout(() => setSavedToast(''), 2000)
  }

  const handleVerifyCurrent = async (e) => {
    e.preventDefault()
    setPwdError('')
    setPwdSuccess('')
    if (!currentPassword.trim()) {
      setPwdError('Please enter your current password.')
      return
    }
    setVerifying(true)
    try {
      await api.verifyCurrentPassword(currentPassword)
      setCurrentVerified(true)
    } catch (err) {
      setCurrentVerified(false)
      setPwdError(err.message || 'Current password is incorrect.')
    } finally {
      setVerifying(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPwdError('')
    setPwdSuccess('')
    if (!/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/.test(newPassword)) {
      setPwdError('Password must be at least 6 characters with 1 uppercase letter, 1 number, and 1 special symbol (e.g., Abc@123).')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirm password do not match.')
      return
    }
    setUpdatingPwd(true)
    try {
      const res = await api.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      })
      setPwdSuccess(res.message || 'Password updated successfully!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setCurrentVerified(false)
    } catch (err) {
      setPwdError(err.message || 'Unable to update password.')
    } finally {
      setUpdatingPwd(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {savedToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xl">
          <CheckCircle2 size={15} />
          <span>{savedToast}</span>
        </div>
      )}

      {/* Header */}
      <div className="card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <span className="icon-tile grid h-12 w-12 place-items-center rounded-2xl">
            <Settings size={24} className="text-white" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">Account Settings</h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Manage your interview preferences, coding defaults, notifications, and account security ({user?.email})
            </p>
          </div>
        </div>
      </div>

      {/* 5 Practical Website Settings */}
      <section className="card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 border-b border-purple-500/15 pb-3">
          <Sparkles size={17} className="text-purple-500" />
          <h2 className="text-base font-bold text-white">Platform Preferences</h2>
        </div>

        <div className="divide-y divide-purple-500/10">
          {/* 1. Default Interview Mode */}
          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-purple-500/15 text-purple-400">
                <GraduationCap size={18} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Default Interview Mode</h3>
                <p className="text-xs text-slate-400">Choose whether mock interviews start with guided mentoring or strict grading.</p>
              </div>
            </div>
            <select
              value={settings.defaultInterviewMode}
              onChange={(e) => updateSetting('defaultInterviewMode', e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none focus:border-purple-400"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
            >
              <option value="LEARNING">Adaptive Learning / Practice</option>
            </select>
          </div>

          {/* 2. Default Coding Language */}
          <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-400">
                <Code2 size={18} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Default Coding Language</h3>
                <p className="text-xs text-slate-400">Pre-selected editor language when opening a new Coding Practice challenge.</p>
              </div>
            </div>
            <select
              value={settings.defaultCodingLang}
              onChange={(e) => updateSetting('defaultCodingLang', e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none focus:border-purple-400"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
            >
              <option value="java">Java</option>
              <option value="python">Python 3</option>
              <option value="javascript">JavaScript</option>
              <option value="cpp">C++</option>
            </select>
          </div>

          {/* 3. Voice Auto-Read */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Volume2 size={18} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">AI Interview Voice Playback</h3>
                <p className="text-xs text-slate-400">Automatically speak interviewer questions and feedback aloud via browser TTS.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSetting('voiceAutoRead', !settings.voiceAutoRead)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${settings.voiceAutoRead ? 'bg-purple-600' : 'bg-slate-600'}`}
            >
              <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${settings.voiceAutoRead ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* 4. Show Reference Transcript */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-500/15 text-indigo-400">
                <ShieldCheck size={18} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Live Reference Transcript</h3>
                <p className="text-xs text-slate-400">Display the read-only conversation transcript below the live voice stage.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSetting('showReferenceTranscript', !settings.showReferenceTranscript)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${settings.showReferenceTranscript ? 'bg-purple-600' : 'bg-slate-600'}`}
            >
              <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${settings.showReferenceTranscript ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* 5. Email Alerts */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-400">
                <Bell size={18} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">Email Notifications &amp; Login Alerts</h3>
                <p className="text-xs text-slate-400">Receive security sign-in alerts and weekly prep reminders via email.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSetting('emailAlerts', !settings.emailAlerts)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${settings.emailAlerts ? 'bg-purple-600' : 'bg-slate-600'}`}
            >
              <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${settings.emailAlerts ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>
      </section>

      {/* Change Password (2-Step Verification: Current First -> Then New) */}
      <section className="card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between border-b border-purple-500/15 pb-3">
          <div className="flex items-center gap-2">
            <Lock size={17} className="text-purple-500" />
            <h2 className="text-base font-bold text-white">Change Password</h2>
          </div>
          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
            currentVerified
              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-500'
              : 'border-purple-500/30 bg-purple-500/10 text-purple-400'
          }`}>
            {currentVerified ? 'Step 2: Set New Password' : 'Step 1: Verify Current Password'}
          </span>
        </div>

        {pwdError && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400">
            <AlertCircle size={15} className="shrink-0" />
            <span>{pwdError}</span>
          </div>
        )}

        {pwdSuccess && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-400">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>{pwdSuccess}</span>
          </div>
        )}

        {/* Step 1: Verify Current Password */}
        {!currentVerified ? (
          <form onSubmit={handleVerifyCurrent} className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="w-full rounded-xl border px-3.5 py-2.5 pr-10 text-xs outline-none focus:border-purple-400"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={verifying || !currentPassword.trim()}
              className="btn-grad keep-white inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-xs font-bold shrink-0 disabled:opacity-50"
              style={{ color: '#ffffff' }}
            >
              {verifying && <Loader2 size={14} className="animate-spin" />}
              <span>{verifying ? 'Verifying...' : 'Verify Current Password'}</span>
            </button>
          </form>
        ) : (
          /* Step 2: Unlocked ONLY after current password matched! */
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
              <CheckCircle2 size={14} className="shrink-0" />
              <span>Current password verified. You can now set a new password.</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 chars, A-Z, 0-9, symbol"
                    className="w-full rounded-xl border px-3.5 py-2.5 pr-10 text-xs outline-none focus:border-purple-400"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type={showNew ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none focus:border-purple-400"
                  style={{ background: 'var(--input-bg)', borderColor: 'var(--input-border)', color: 'var(--input-text)' }}
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={updatingPwd}
                className="btn-grad keep-white inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-50"
                style={{ color: '#ffffff' }}
              >
                {updatingPwd && <Loader2 size={14} className="animate-spin" />}
                <span>{updatingPwd ? 'Updating...' : 'Update Password'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentVerified(false)
                  setCurrentPassword('')
                  setNewPassword('')
                  setConfirmPassword('')
                  setPwdError('')
                }}
                className="btn-ghost rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
