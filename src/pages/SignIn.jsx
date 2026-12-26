import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  LogIn,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Sun,
  Moon,
  ShieldCheck,
  KeyRound,
  X,
  RefreshCw,
} from 'lucide-react'
import Logo from '../components/Logo.jsx'
import ModalPortal from '../components/ModalPortal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../data/api.js'
import Robot from '../assets/illustrations/Robot.jsx'

const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]{0,62}[a-zA-Z0-9])?@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/
const STRONG_PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/
const STRONG_PASSWORD_MSG = 'Password must be at least 6 characters with 1 uppercase letter, 1 number, and 1 special symbol (e.g., Abc@123).'

export default function SignIn() {
  const { signin, sendLoginOtp, verifyLoginOtp, verifySignupOtp, isAuthenticated } = useAuth()
  const nav = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname || '/dashboard'

  const [theme, setTheme] = useState(() => localStorage.getItem('iv-theme') || 'dark')
  const [authMode, setAuthMode] = useState('password') // 'password' | 'otp'
  const [otpStep, setOtpStep] = useState('request') // 'request' | 'verify'
  const [otpPurpose, setOtpPurpose] = useState('LOGIN') // 'LOGIN' | 'SIGNUP'
  const [otpCode, setOtpCode] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Forgot Password via SMTP OTP Modal state
  const [forgotOpen, setForgotOpen] = useState(false)
  const [fpStep, setFpStep] = useState('request') // 'request' | 'verify'
  const [fpForm, setFpForm] = useState({
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [fpShowPwd, setFpShowPwd] = useState(false)
  const [fpLoading, setFpLoading] = useState(false)
  const [fpResendCooldown, setFpResendCooldown] = useState(0)
  const [fpError, setFpError] = useState('')
  const [fpInfo, setFpInfo] = useState('')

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

  useEffect(() => {
    if (fpResendCooldown <= 0) return
    const timer = setInterval(() => {
      setFpResendCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [fpResendCooldown])

  const switchMode = (mode) => {
    setAuthMode(mode)
    setOtpStep('request')
    setOtpPurpose('LOGIN')
    setOtpCode('')
    setError('')
    setSuccessMsg('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    if (authMode === 'password') {
      if (!email.trim() || !password) {
        setError('Please enter both your email address and password.')
        return
      }
      setLoading(true)
      try {
        await signin({ email: email.trim(), password })
        nav(redirectTo, { replace: true })
      } catch (err) {
        if (err.code === 'EMAIL_NOT_VERIFIED') {
          setAuthMode('otp')
          setOtpPurpose('SIGNUP')
          setOtpStep('verify')
          setOtpCode('')
          setResendCooldown(60)
          setSuccessMsg(
            err.message || 'Your email is not verified yet. Enter the 6-digit verification code sent to your inbox.'
          )
        } else {
          setError(err.message || 'Incorrect email or password. Please check your credentials.')
        }
      } finally {
        setLoading(false)
      }
      return
    }

    // Email OTP Mode
    if (!STRICT_EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address (e.g., name@gmail.com).')
      return
    }

    if (otpStep === 'request') {
      setLoading(true)
      try {
        const res = await sendLoginOtp(email.trim())
        setOtpPurpose('LOGIN')
        setOtpStep('verify')
        setOtpCode('')
        setResendCooldown(60)
        setSuccessMsg(res?.message || '6-digit login code sent to your email!')
      } catch (err) {
        setError(err.message || 'Could not send login OTP.')
      } finally {
        setLoading(false)
      }
    } else {
      const code = otpCode.trim()
      if (!/^\d{6}$/.test(code)) {
        setError('Please enter the 6-digit verification code from your email.')
        return
      }
      setLoading(true)
      try {
        if (otpPurpose === 'SIGNUP') {
          await verifySignupOtp(email.trim(), code)
        } else {
          await verifyLoginOtp(email.trim(), code)
        }
        nav(redirectTo, { replace: true })
      } catch (err) {
        const msg = err.message || 'Invalid or expired OTP code.'
        setError(msg)
        if (err.status === 429 || /maximum\s*5|too many|0 attempt/i.test(msg)) {
          setTimeout(() => nav('/', { replace: true }), 1400)
        }
      } finally {
        setLoading(false)
      }
    }
  }

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resendLoading || !email.trim()) return
    setError('')
    setSuccessMsg('')
    setResendLoading(true)
    try {
      const res = await api.resendOtp({ email: email.trim(), purpose: otpPurpose })
      setResendCooldown(60)
      setSuccessMsg(res?.message || 'A fresh 6-digit code has been sent to your email.')
    } catch (err) {
      setError(err.message || 'Failed to resend OTP code.')
    } finally {
      setResendLoading(false)
    }
  }

  const handleSendForgotOtp = async () => {
    setFpError('')
    setFpInfo('')
    const trimmed = fpForm.email.trim()
    if (!STRICT_EMAIL_REGEX.test(trimmed)) {
      setFpError('Please enter a valid account email address (e.g., name@gmail.com).')
      return
    }
    setFpLoading(true)
    try {
      const res = await api.sendForgotPasswordOtp(trimmed)
      setFpStep('verify')
      setFpResendCooldown(60)
      setFpInfo(res?.message || `A 6-digit reset OTP has been sent to ${trimmed}.`)
    } catch (err) {
      setFpError(err.message || 'Could not send reset OTP. Please check your email address.')
    } finally {
      setFpLoading(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    setFpError('')
    setFpInfo('')

    if (fpStep === 'request') {
      await handleSendForgotOtp()
      return
    }

    if (!/^\d{6}$/.test(fpForm.otp.trim())) {
      setFpError('Please enter the 6-digit OTP sent to your email.')
      return
    }
    if (!STRONG_PASSWORD_REGEX.test(fpForm.newPassword)) {
      setFpError(STRONG_PASSWORD_MSG)
      return
    }
    if (fpForm.newPassword !== fpForm.confirmPassword) {
      setFpError('New password and confirm password do not match.')
      return
    }

    setFpLoading(true)
    try {
      const res = await api.resetPasswordWithOtp({
        email: fpForm.email.trim(),
        otp: fpForm.otp.trim(),
        newPassword: fpForm.newPassword,
        confirmPassword: fpForm.confirmPassword,
      })
      setEmail(fpForm.email.trim())
      setPassword('')
      setForgotOpen(false)
      setFpStep('request')
      setFpForm({ email: '', otp: '', newPassword: '', confirmPassword: '' })
      setSuccessMsg(res?.message || 'Password reset successfully! Please sign in with your new password.')
    } catch (err) {
      const msg = err.message || 'Invalid OTP or failed to reset password.'
      setFpError(msg)
      if (err.status === 429 || /maximum\s*5|too many|0 attempt/i.test(msg)) {
        setTimeout(() => {
          setForgotOpen(false)
          nav('/', { replace: true })
        }, 1400)
      }
    } finally {
      setFpLoading(false)
    }
  }

  const openForgotModal = () => {
    setFpError('')
    setFpInfo('')
    setFpStep('request')
    setFpForm({
      email: email.trim(),
      otp: '',
      newPassword: '',
      confirmPassword: '',
    })
    setForgotOpen(true)
  }

  return (
    <div
      className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-6 lg:px-8 transition-colors duration-300"
      style={{
        background: 'var(--layout-radial)',
        color: 'var(--text-main)',
      }}
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-[1520px] items-center justify-between px-1 sm:px-4">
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

      {/* Split Layout: Centered single card on Mobile & Tablet, Spacious Full-Width Split on Desktop (lg+) */}
      <div className="mx-auto my-6 grid w-full max-w-[1520px] flex-1 grid-cols-1 items-center gap-8 px-1 sm:px-4 lg:grid-cols-12 lg:gap-12">
        {/* Left Half: Brand Showcase + Robot Illustration */}
        <div className="hidden lg:flex lg:col-span-7 flex-col items-center justify-center text-center px-6">
          <div className="relative flex w-full max-w-2xl flex-col items-center">
            <div className="pointer-events-none absolute inset-0 -z-10 m-auto h-72 w-72 rounded-full bg-purple-600/20 blur-3xl" />
            <Robot laptop size={330} className="drop-shadow-[0_18px_32px_rgba(0,0,0,0.3)]" />
            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 bg-purple-500/10 px-3.5 py-1 text-xs font-semibold text-purple-400">
              <Sparkles size={13} />
              <span>Intervexa AI Studio</span>
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white">
              AI-Powered Technical Interview &amp; Coding Arena
            </h2>
            <p className="mt-2 max-w-lg text-sm text-slate-400 leading-relaxed">
              Practice live algorithmic problems, simulate voice-based AI mock interviews tailored to your resume, and track real readiness growth.
            </p>
            <div className="mt-6 grid w-full grid-cols-3 gap-3 text-left">
              {[
                { title: 'Live Voice AI', desc: 'Adaptive AI mock rounds with session memory' },
                { title: '4-Language IDE', desc: 'Java, Python, C++ & JS with Monaco editor' },
                { title: 'Resume RAG', desc: 'Questions grounded directly in your projects' },
              ].map((f) => (
                <div key={f.title} className="card rounded-2xl p-3.5 border border-purple-500/15">
                  <div className="text-xs font-bold text-white">{f.title}</div>
                  <p className="mt-1 text-[11px] text-slate-400 leading-snug">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Half: Main Auth Card */}
        <div className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-lg lg:ml-auto">
          <div className="card relative overflow-hidden rounded-3xl p-7 sm:p-9 shadow-2xl">
          <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-purple-600/20 blur-3xl" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <Logo />
            <h1 className="mt-5 text-2xl font-black tracking-tight text-white">Welcome Back</h1>
            <p className="mt-1 text-xs text-slate-400">
              Sign in to access your AI mock interviews, coding arena &amp; analytics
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

          {/* Sign-In Mode Tabs */}
          <div
            className="relative z-10 mt-6 grid grid-cols-2 gap-1 rounded-xl border p-1"
            style={{
              background: 'var(--input-bg)',
              borderColor: 'var(--input-border)',
            }}
          >
            <button
              type="button"
              onClick={() => switchMode('password')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                authMode === 'password'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-purple-400'
              }`}
            >
              <Lock size={13} />
              <span>Password</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('otp')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                authMode === 'otp'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-purple-400'
              }`}
            >
              <Mail size={13} />
              <span>Email OTP</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 mt-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={authMode === 'otp' && otpStep === 'verify'}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border py-2.5 pl-10 pr-4 text-xs outline-none transition-all focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25 disabled:opacity-70"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--input-text)',
                  }}
                />
              </div>
            </div>

            {authMode === 'password' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">Password</label>
                  <button
                    type="button"
                    onClick={openForgotModal}
                    className="text-[11px] font-semibold text-purple-500 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border py-2.5 pl-10 pr-10 text-xs outline-none transition-all focus:border-purple-400 focus:ring-2 focus:ring-purple-400/25"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--input-border)',
                      color: 'var(--input-text)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-400"
                    aria-label="Toggle password visibility"
                  >
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            ) : otpStep === 'verify' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">
                    {otpPurpose === 'SIGNUP' ? 'Account Verification Code' : '6-Digit Login OTP'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('request')
                      setOtpPurpose('LOGIN')
                      setOtpCode('')
                      setError('')
                      setSuccessMsg('')
                    }}
                    className="text-[11px] font-semibold text-purple-500 hover:underline"
                  >
                    Change Email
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
                  <span className="text-slate-400">Expires in 10 minutes</span>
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
            ) : (
              <p className="rounded-xl border border-purple-500/20 bg-purple-500/5 px-3 py-2.5 text-[11px] text-slate-400">
                We&apos;ll send a 6-digit one-time passcode via SMTP to verify your identity without a password.
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-grad flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold text-white shadow-lg disabled:opacity-60"
            >
              <LogIn size={15} />
              <span>
                {loading
                  ? 'Please wait...'
                  : authMode === 'password'
                    ? 'Sign In'
                    : otpStep === 'request'
                      ? 'Send Login OTP'
                      : otpPurpose === 'SIGNUP'
                        ? 'Verify Email & Sign In'
                        : 'Verify OTP & Sign In'}
              </span>
            </button>
          </form>

            <div className="relative z-10 mt-6 border-t border-purple-500/15 pt-5 text-center text-xs text-slate-400">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="font-bold text-purple-500 hover:underline">
                Create one now
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password via SMTP OTP Modal (Portaled for full-screen blur!) */}
      {forgotOpen && (
        <ModalPortal>
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-3 sm:p-4 backdrop-blur-md">
          <div
            className="card w-full max-w-[calc(100vw-24px)] sm:max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto overflow-x-hidden"
            style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
          >
            <div className="flex items-start justify-between border-b border-purple-500/15 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-purple-500/15 text-purple-500 shrink-0">
                  <KeyRound size={18} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-white">Forgot Password</h2>
                  <p className="text-[11px] text-slate-400">
                    {fpStep === 'request'
                      ? 'Enter your email to receive a 6-digit SMTP OTP'
                      : 'Enter the OTP from your inbox and set a new password'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            {fpInfo && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-2.5 text-xs text-emerald-500">
                <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                <span>{fpInfo}</span>
              </div>
            )}

            {fpError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-2.5 text-xs text-rose-400">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{fpError}</span>
              </div>
            )}

            <form onSubmit={handleForgotSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  {fpStep === 'verify' && (
                    <button
                      type="button"
                      onClick={() => {
                        setFpStep('request')
                        setFpInfo('')
                        setFpError('')
                      }}
                      className="text-[11px] font-semibold text-purple-500 hover:underline"
                    >
                      Change Email
                    </button>
                  )}
                </div>
                <input
                  type="email"
                  required
                  disabled={fpStep === 'verify'}
                  value={fpForm.email}
                  onChange={(e) => setFpForm({ ...fpForm, email: e.target.value })}
                  placeholder="you@gmail.com"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none focus:border-purple-400 disabled:opacity-70"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--input-border)',
                    color: 'var(--input-text)',
                  }}
                />
              </div>

              {fpStep === 'verify' && (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-300">6-Digit OTP</label>
                      <button
                        type="button"
                        onClick={handleSendForgotOtp}
                        disabled={fpResendCooldown > 0 || fpLoading}
                        className="text-[11px] font-semibold text-purple-400 hover:underline disabled:opacity-50"
                      >
                        {fpResendCooldown > 0 ? `Resend in ${fpResendCooldown}s` : 'Resend OTP'}
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      autoFocus
                      value={fpForm.otp}
                      onChange={(e) => setFpForm({ ...fpForm, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      placeholder="000000"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-center font-mono text-sm font-bold tracking-[0.4em] outline-none focus:border-purple-400"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--input-border)',
                        color: 'var(--input-text)',
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">New Password</label>
                    <input
                      type={fpShowPwd ? 'text' : 'password'}
                      required
                      value={fpForm.newPassword}
                      onChange={(e) => setFpForm({ ...fpForm, newPassword: e.target.value })}
                      placeholder="Min 6 chars, A-Z, 0-9, symbol"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none focus:border-purple-400"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--input-border)',
                        color: 'var(--input-text)',
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">Confirm New Password</label>
                    <input
                      type={fpShowPwd ? 'text' : 'password'}
                      required
                      value={fpForm.confirmPassword}
                      onChange={(e) => setFpForm({ ...fpForm, confirmPassword: e.target.value })}
                      placeholder="Re-enter new password"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none focus:border-purple-400"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--input-border)',
                        color: 'var(--input-text)',
                      }}
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fpShowPwd}
                      onChange={(e) => setFpShowPwd(e.target.checked)}
                      className="rounded border-purple-500/30"
                    />
                    <span>Show passwords</span>
                  </label>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="btn-ghost rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={fpLoading}
                  className="btn-grad keep-white rounded-xl px-5 py-2 text-xs font-bold text-white shadow-md disabled:opacity-60"
                  style={{ color: '#ffffff' }}
                >
                  {fpLoading
                    ? 'Please wait...'
                    : fpStep === 'request'
                      ? 'Send OTP'
                      : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </ModalPortal>
      )}

      <div className="mx-auto flex items-center gap-1.5 text-[11px] text-slate-400">
        <ShieldCheck size={14} className="text-emerald-500" />
        <span>Secured with BCrypt Password Hashing &amp; Signed JWT Sessions</span>
      </div>
    </div>
  )
}
