import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  GraduationCap,
  Building,
  ArrowLeft,
  UserPlus,
  AlertCircle,
  Sun,
  Moon,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from 'lucide-react'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../data/api.js'
import Robot from '../assets/illustrations/Robot.jsx'

export default function SignUp() {
  const { signup, verifySignupOtp, isAuthenticated } = useAuth()
  const nav = useNavigate()

  const [theme, setTheme] = useState(() => localStorage.getItem('iv-theme') || 'dark')
  const [otpStep, setOtpStep] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    branch: 'Computer Science',
    college: '',
    password: '',
    confirmPassword: '',
  })
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('iv-theme', theme)
  }, [theme])

  useEffect(() => {
    if (isAuthenticated) {
      nav('/dashboard', { replace: true })
    }
  }, [isAuthenticated, nav])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  const pwdScore = (() => {
    const p = form.password
    let s = 0
    if (p.length >= 6) s++
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++
    if (/\d/.test(p)) s++
    if (/[^A-Za-z0-9]/.test(p)) s++
    return s
  })()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    if (otpStep) {
      const code = otpCode.trim()
      if (!/^\d{6}$/.test(code)) {
        setError('Please enter the 6-digit verification code sent to your email.')
        return
      }
      setLoading(true)
      try {
        await verifySignupOtp(form.email.trim(), code)
        nav('/dashboard', { replace: true })
      } catch (err) {
        setError(err.message || 'Invalid or expired verification code.')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!/^[a-zA-Z ]+$/.test(form.name.trim())) {
      setError('Full name should contain only letters and spaces.')
      return
    }
    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.')
      return
    }
    if (!form.email.trim().includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const res = await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        branch: form.branch.trim(),
        college: form.college.trim(),
      })
      if (res?.verificationRequired) {
        setOtpStep(true)
        setOtpCode('')
        setResendCooldown(60)
        setSuccessMsg(res.message || `A 6-digit verification code has been sent to ${form.email.trim()}.`)
      } else {
        nav('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err.message || 'Sign up failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendLoading || !form.email.trim()) return
    setError('')
    setSuccessMsg('')
    setResendLoading(true)
    try {
      const res = await api.resendOtp({ email: form.email.trim(), purpose: 'SIGNUP' })
      setResendCooldown(60)
      setSuccessMsg(res?.message || 'A fresh 6-digit verification code has been sent.')
    } catch (err) {
      setError(err.message || 'Failed to resend verification code.')
    } finally {
      setResendLoading(false)
    }
  }

  return (
      <div
          className="min-h-screen flex flex-col px-4 py-6 sm:px-6 lg:px-8 transition-colors duration-300"
          style={{
            background: 'var(--layout-radial)',
            color: 'var(--text-main)',
          }}
      >
        {/* Top Bar */}
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
          <Link
              to="/"
              className="btn-ghost inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </Link>

          <button
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle theme"
              className="btn-ghost grid h-9 w-9 place-items-center rounded-xl"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        {/* Split Layout: Left Project Visual / Right Sign Up Card */}
        <div className="mx-auto my-6 grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 md:grid-cols-2 lg:gap-12">
          {/* Left Half: Landing Page Robot Illustration */}
          <div className="hidden md:flex flex-col items-center justify-center text-center px-4">
            <div className="relative flex flex-col items-center">
              <div className="pointer-events-none absolute inset-0 -z-10 m-auto h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
              <Robot laptop size={320} className="drop-shadow-[0_18px_32px_rgba(0,0,0,0.3)]" />
              <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-purple-500/10 px-3 py-1 text-[11px] font-semibold text-purple-400">
                Intervexa AI Studio
              </span>
              <h2 className="mt-3 text-xl font-black tracking-tight text-white">
                AI-Powered Technical Interview &amp; Coding Arena
              </h2>
              <p className="mt-1.5 max-w-md text-xs text-slate-400">
                Practice live algorithmic problems, simulate AI interviews &amp; track your readiness.
              </p>
            </div>
          </div>

          {/* Right Half: Main Sign Up Card */}
          <div className="mx-auto w-full max-w-lg md:ml-auto">
            <div className="card relative w-full overflow-hidden rounded-3xl p-7 sm:p-9 shadow-2xl">
            <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-indigo-600/20 blur-3xl" />

            <div className="relative z-10 flex flex-col items-center text-center">
              <Logo />
              <h1 className="mt-5 text-2xl font-black tracking-tight text-white">
                Create Your Account
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Start practicing AI mock interviews & algorithmic coding challenges
              </p>
            </div>

            {successMsg && (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-400">
                  <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
            )}

            {error && (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-400">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="relative z-10 mt-6 space-y-4">
              {otpStep ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-300">6-Digit Verification Code</label>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep(false)
                          setOtpCode('')
                          setError('')
                          setSuccessMsg('')
                        }}
                        className="text-[11px] font-semibold text-purple-500 hover:underline"
                      >
                        Edit Details
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        autoFocus
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full rounded-xl border py-2.5 pl-10 pr-4 text-center font-mono text-sm font-bold tracking-[0.45em] outline-none transition-all focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                        style={{
                          background: 'var(--input-bg)',
                          borderColor: 'var(--input-border)',
                          color: 'var(--input-text)',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-0.5 text-[11px]">
                      <span className="text-slate-400">Sent to {form.email}</span>
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resendCooldown > 0 || resendLoading}
                        className="inline-flex items-center gap-1 font-semibold text-purple-400 hover:underline disabled:opacity-50"
                      >
                        <RefreshCw size={11} className={resendLoading ? 'animate-spin' : ''} />
                        <span>
                          {resendLoading
                            ? 'Sending...'
                            : resendCooldown > 0
                              ? `Resend in ${resendCooldown}s`
                              : 'Resend OTP'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-grad flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-lg disabled:opacity-60"
                  >
                    <CheckCircle2 size={15} />
                    <span>{loading ? 'Verifying...' : 'Verify Email & Continue'}</span>
                  </button>
                </div>
              ) : (
              <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Full Name</label>
                  <div className="relative">
                    <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                    <input
                        type="text"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Alex Johnson"
                        className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-xs outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                        style={{
                          background: 'var(--input-bg)',
                          borderColor: 'var(--input-border)',
                          color: 'var(--input-text)',
                        }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <div className="relative">
                    <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                    <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="alex@example.com"
                        className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-xs outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                        style={{
                          background: 'var(--input-bg)',
                          borderColor: 'var(--input-border)',
                          color: 'var(--input-text)',
                        }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Branch / Specialization</label>
                  <div className="relative">
                    <GraduationCap size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                    <input
                        type="text"
                        value={form.branch}
                        onChange={(e) => setForm({ ...form, branch: e.target.value })}
                        placeholder="Computer Science"
                        className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-xs outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                        style={{
                          background: 'var(--input-bg)',
                          borderColor: 'var(--input-border)',
                          color: 'var(--input-text)',
                        }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">College / Organization</label>
                  <div className="relative">
                    <Building size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                    <input
                        type="text"
                        value={form.college}
                        onChange={(e) => setForm({ ...form, college: e.target.value })}
                        placeholder="COEP / IIT / Tech Corp"
                        className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-xs outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                        style={{
                          background: 'var(--input-bg)',
                          borderColor: 'var(--input-border)',
                          color: 'var(--input-text)',
                        }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Password</label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                    <input
                        type={showPwd ? 'text' : 'password'}
                        required
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="Min 6 characters"
                        className="w-full rounded-xl border py-2.5 pl-10 pr-9 text-xs outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                        style={{
                          background: 'var(--input-bg)',
                          borderColor: 'var(--input-border)',
                          color: 'var(--input-text)',
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-400"
                        aria-label="Toggle password visibility"
                    >
                      {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Confirm Password</label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                    <input
                        type={showPwd ? 'text' : 'password'}
                        required
                        value={form.confirmPassword}
                        onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                        placeholder="Re-enter password"
                        className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-xs outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                        style={{
                          background: 'var(--input-bg)',
                          borderColor: 'var(--input-border)',
                          color: 'var(--input-text)',
                        }}
                    />
                  </div>
                </div>
              </div>

              {/* Password Strength Meter */}
              {form.password && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((lvl) => (
                          <div
                              key={lvl}
                              className={`h-1.5 rounded-full transition-all ${
                                  pwdScore >= lvl
                                      ? pwdScore <= 1
                                          ? 'bg-rose-500'
                                          : pwdScore <= 2
                                              ? 'bg-amber-400'
                                              : 'bg-emerald-500'
                                      : 'bg-purple-500/15'
                              }`}
                          />
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <CheckCircle2 size={11} className={pwdScore >= 3 ? 'text-emerald-500' : 'text-slate-400'} />
                      <span>
                    Strength:{' '}
                        {pwdScore <= 1 ? 'Weak' : pwdScore === 2 ? 'Moderate' : pwdScore === 3 ? 'Strong' : 'Very Strong'}
                  </span>
                    </p>
                  </div>
              )}

              <button
                  type="submit"
                  disabled={loading}
                  className="btn-grad flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-lg disabled:opacity-60"
              >
                <UserPlus size={15} />
                <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
              </button>
              </>
              )}
            </form>

            <div className="relative z-10 mt-6 border-t border-purple-500/15 pt-5 text-center text-xs text-slate-400">
              Already have an account?{' '}
              <Link to="/signin" className="font-bold text-purple-500 hover:underline">
                Sign In
              </Link>
            </div>
            </div>
          </div>
        </div>

        <div className="mx-auto flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck size={14} className="text-emerald-500" />
          <span>Passwords salted &amp; hashed with BCrypt • Sensitive PII encrypted at rest</span>
        </div>
      </div>
  )
}