import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Sun,
  Moon,
  Bell,
  ChevronDown,
  Menu,
  User,
  Settings,
  LogOut,
  X,
  CheckCheck,
  Code2,
  ArrowRight,
  Compass,
} from 'lucide-react'
import Avatar from '../assets/avatars/Avatar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../data/api.js'
import { navMain } from '../data/navConfig.js'

function useOutside(ref, cb) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && cb()
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [ref, cb])
}

export default function TopNavbar({ onMenu, theme, setTheme }) {
  const { user, signout } = useAuth()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [problemMatches, setProblemMatches] = useState([])
  const [searching, setSearching] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profOpen, setProfOpen] = useState(false)
  const [notifs, setNotifs] = useState([])
  const sRef = useRef(null)
  const inputRef = useRef(null)
  const nRef = useRef(null)
  const pRef = useRef(null)

  useOutside(sRef, () => setSearchOpen(false))
  useOutside(nRef, () => setNotifOpen(false))
  useOutside(pRef, () => setProfOpen(false))

  useEffect(() => {
    api
      .getDashboard()
      .then((res) => {
        if (res?.notifications) setNotifs(res.notifications)
      })
      .catch(() => { })
  }, [])

  // Keyboard shortcut Ctrl+K / Cmd+K to focus search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Live backend search for problems, topics & pages
  useEffect(() => {
    const trimmed = q.trim()
    if (!trimmed) {
      setProblemMatches([])
      return
    }
    setSearching(true)
    const timer = setTimeout(() => {
      api
        .getCodingProblems({ search: trimmed, page: 1, pageSize: 5 })
        .then((res) => setProblemMatches(res?.problems || []))
        .catch(() => setProblemMatches([]))
        .finally(() => setSearching(false))
    }, 200)
    return () => clearTimeout(timer)
  }, [q])

  const trimmedQuery = q.trim().toLowerCase()
  const pageMatches = trimmedQuery
    ? navMain.filter((item) => item.label.toLowerCase().includes(trimmedQuery))
    : []

  const dark = theme === 'dark'
  const unreadCount = notifs.filter((n) => !n.read).length

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsRead()
      setNotifs((prev) => prev.map((n) => ({ ...n, read: true })))
    } catch {
      // ignore
    }
  }

  const handleSignOut = async () => {
    setProfOpen(false)
    await signout()
    nav('/')
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (q.trim()) {
      setSearchOpen(false)
      nav(`/coding-practice?search=${encodeURIComponent(q.trim())}`)
    }
  }

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-xl sm:px-6 shadow-sm"
      style={{
        background: 'var(--header-bg)',
        borderColor: 'var(--header-border)',
      }}
    >
      {/* Left: Mobile hamburger menu & Working Search Bar */}
      <div className="flex flex-1 min-w-0 items-center gap-2 sm:gap-3">
        <button
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-purple-500/20 bg-purple-500/10 text-slate-400 hover:text-purple-600 lg:hidden"
          onClick={onMenu}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div ref={sRef} className="relative flex-1 min-w-0 max-w-[440px]">
          <form onSubmit={handleSearchSubmit} className="relative w-full">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400"
            />
            <input
              ref={inputRef}
              value={q}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQ(e.target.value)
                setSearchOpen(true)
              }}
              placeholder="Search problems, topics, pages..."
              className="w-full rounded-xl border py-2.5 pl-10 pr-12 text-xs outline-none transition-all focus:border-purple-400 focus:ring-2 focus:ring-purple-400/20"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--input-border)',
                color: 'var(--input-text)',
              }}
            />
            {q ? (
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  setProblemMatches([])
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600"
              >
                <X size={14} />
              </button>
            ) : (
              <span className="pointer-events-none hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 rounded border border-purple-500/20 bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-purple-500">
                ⌘K
              </span>
            )}
          </form>

          {/* Live Search Dropdown */}
          {searchOpen && q.trim().length > 0 && (
            <div
              className="card fixed sm:absolute left-3 right-3 sm:left-0 sm:right-0 top-[68px] sm:top-full z-50 sm:mt-2 overflow-hidden rounded-2xl p-2 shadow-2xl border"
              style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
            >
              {searching ? (
                <div className="p-3 text-center text-xs text-slate-400">Searching...</div>
              ) : problemMatches.length === 0 && pageMatches.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-400">
                  No matches found for &ldquo;{q}&rdquo;. Press Enter to search all problems.
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {pageMatches.length > 0 && (
                    <div>
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Pages
                      </div>
                      {pageMatches.map((item) => (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false)
                            setQ('')
                            nav(item.to)
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-200 hover:bg-purple-500/15 hover:text-purple-400 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Compass size={14} className="text-purple-500" />
                            <span>{item.label}</span>
                          </span>
                          <ArrowRight size={12} />
                        </button>
                      ))}
                    </div>
                  )}

                  {problemMatches.length > 0 && (
                    <div>
                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Coding Problems
                      </div>
                      {problemMatches.map((prob) => (
                        <button
                          key={prob.id}
                          type="button"
                          onClick={() => {
                            setSearchOpen(false)
                            setQ('')
                            nav(`/coding-practice/problem/${prob.id}`)
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-purple-500/15 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Code2 size={14} className="text-purple-500 shrink-0" />
                            <span className="font-mono text-slate-400">#{prob.id}</span>
                            <span className="font-semibold text-white truncate">{prob.title}</span>
                          </div>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                              prob.difficulty === 'Easy'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : prob.difficulty === 'Medium'
                                  ? 'bg-amber-500/15 text-amber-400'
                                  : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {prob.difficulty}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-purple-500/20 bg-purple-500/10 py-2 text-[11px] font-bold text-purple-400 hover:bg-purple-500/20"
                  >
                    <span>See all results in Coding Practice</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        <div
          className="hidden items-center rounded-xl border p-1 sm:flex"
          style={{
            background: 'var(--input-bg)',
            borderColor: 'var(--input-border)',
          }}
        >
          <button
            onClick={() => setTheme('light')}
            aria-label="Light mode"
            className={`grid h-7 w-8 place-items-center rounded-lg transition-all ${
              !dark ? 'bg-amber-400/25 text-amber-600 shadow-sm font-bold' : 'text-slate-400 hover:text-purple-600'
            }`}
          >
            <Sun size={16} />
          </button>
          <button
            onClick={() => setTheme('dark')}
            aria-label="Dark mode"
            className={`grid h-7 w-8 place-items-center rounded-lg transition-all ${
              dark ? 'bg-purple-600/40 text-purple-200 shadow-sm font-bold' : 'text-slate-400 hover:text-purple-600'
            }`}
          >
            <Moon size={16} />
          </button>
        </div>

        {/* Notifications Dropdown */}
        <div className="relative" ref={nRef}>
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative grid h-10 w-10 place-items-center rounded-xl border text-slate-400 transition-colors hover:border-purple-400 hover:text-purple-600"
            style={{
              background: 'var(--input-bg)',
              borderColor: 'var(--input-border)',
            }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-rose-500 text-[10px] font-black text-white shadow-md">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              className="card fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-full z-50 sm:mt-2 w-auto sm:w-80 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl p-2 shadow-2xl border"
              style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center justify-between border-b border-purple-500/10 px-3 py-2">
                <span className="text-xs font-bold text-white">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-[11px] font-medium text-purple-600 hover:underline"
                  >
                    <CheckCheck size={12} />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="mt-1 flex flex-col gap-1 max-h-64 overflow-y-auto">
                {notifs.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">No notifications yet.</div>
                ) : (
                  notifs.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-xl p-2.5 transition-colors ${n.read
                        ? 'hover:bg-purple-500/10 opacity-70'
                        : 'bg-purple-500/15 hover:bg-purple-500/25'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-slate-200">{n.text}</p>
                        {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-purple-500 mt-1" />}
                      </div>
                      <span className="mt-1 block text-[10px] text-slate-400">{n.time}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={pRef}>
          <button
            onClick={() => setProfOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-xl border border-transparent p-1 transition-colors hover:border-purple-500/20 hover:bg-purple-500/10"
          >
            <Avatar size={38} />
            <div className="hidden text-left leading-tight sm:block">
              <div className="text-xs font-bold text-white">{user?.name || 'Candidate'}</div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Online</span>
              </div>
            </div>
            <ChevronDown
              size={15}
              className={`text-slate-400 transition-transform duration-200 ${
                profOpen ? 'rotate-180 text-purple-600' : ''
              }`}
            />
          </button>

          {profOpen && (
            <div
              className="card fixed sm:absolute right-3 sm:right-0 top-[68px] sm:top-full z-50 sm:mt-2 w-56 max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl p-1.5 shadow-2xl border"
              style={{ backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' }}
            >
              <div className="border-b border-purple-500/10 px-3 py-2">
                <p className="text-xs font-bold text-white">{user?.name}</p>
                <p className="truncate text-[10px] text-slate-400">{user?.email}</p>
              </div>

              <div className="mt-1 flex flex-col gap-0.5">
                <Link
                  to="/my-profile"
                  onClick={() => setProfOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-purple-500/10 hover:text-purple-600 transition-colors"
                >
                  <User size={15} className="text-purple-500" />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setProfOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 hover:bg-purple-500/10 hover:text-purple-600 transition-colors"
                >
                  <Settings size={15} className="text-purple-500" />
                  <span>Account Settings</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
