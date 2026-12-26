import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { MessageSquare, X, ArrowUp } from 'lucide-react'
import Sidebar from '../components/Sidebar.jsx'
import TopNavbar from '../components/TopNavbar.jsx'
import AIAssistant from '../components/AIAssistant.jsx'
import ModalPortal from '../components/ModalPortal.jsx'

const GLOBAL_SUGGESTIONS = [
  { icon: 'MessageSquare', text: 'Practice questions for Java' },
  { icon: 'BarChart3', text: 'Analyze my weak topics' },
  { icon: 'Lightbulb', text: 'System design interview tips' },
]

export default function DashboardLayout() {
  const [open, setOpen] = useState(false)
  const [floatingAiOpen, setFloatingAiOpen] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('iv-sidebar-collapsed') === 'true')
  const [theme, setTheme] = useState(() => localStorage.getItem('iv-theme') || 'dark')
  const location = useLocation()
  const mainRef = useRef(null)

  const isDashboard = location.pathname === '/dashboard'
  const isLiveInterview = location.pathname.startsWith('/mock-interview/session')
  // On /dashboard show floating AI button only on mobile/tablet (< xl, since desktop shows it inline);
  // on all other pages (except live voice interview) show it across all screen sizes!
  const showFloatingAi = !isLiveInterview

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('iv-theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('iv-sidebar-collapsed', String(collapsed))
  }, [collapsed])

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0
    }
    setShowTop(false)
    setFloatingAiOpen(false)
  }, [location.pathname])

  return (
    <div
      className="flex h-screen overflow-hidden transition-colors duration-300"
      style={{
        background: 'var(--layout-radial)',
        color: 'var(--text-main)',
      }}
    >
      <Sidebar
        open={open}
        onClose={() => setOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopNavbar onMenu={() => setOpen(true)} theme={theme} setTheme={setTheme} />
        <main
          ref={mainRef}
          onScroll={(e) => setShowTop(e.currentTarget.scrollTop > 260)}
          className="min-h-0 flex-1 overflow-y-auto px-4 pt-5 pb-8 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-[1560px]">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Scroll to Top Button (visible only when scrolled down inside main content) */}
      <button
        type="button"
        onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        title="Back to top"
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[88] grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-full border shadow-lg transition-all duration-300 ${
          showTop && !floatingAiOpen
            ? 'opacity-100 translate-y-0 pointer-events-auto hover:scale-105'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
        style={{
          backgroundColor: 'var(--side)',
          borderColor: 'var(--card-border)',
          color: 'var(--text-main)',
        }}
      >
        <ArrowUp size={18} />
      </button>

      {/* Global Floating AI Assistant Icon & Popup Window */}
      {showFloatingAi && (
        <div className={isDashboard ? 'xl:hidden' : ''}>
          <button
            type="button"
            onClick={() => setFloatingAiOpen((v) => !v)}
            aria-label={floatingAiOpen ? 'Close AI Assistant' : 'Open AI Assistant'}
            title="AI Assistant"
            className="btn-grad keep-white fixed bottom-5 right-5 z-[90] flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full shadow-[0_12px_32px_rgba(124,77,255,0.45)] transition-transform hover:scale-105 active:scale-95"
            style={{ color: '#ffffff' }}
          >
            {floatingAiOpen ? <X size={22} /> : <MessageSquare size={22} />}
          </button>

          {floatingAiOpen && (
            <ModalPortal>
              <div
                className="fixed inset-0 z-[85] bg-black/45 backdrop-blur-[2px]"
                onClick={() => setFloatingAiOpen(false)}
              />
              <div className="fixed bottom-24 left-3 right-3 sm:left-auto sm:right-5 sm:w-[390px] z-[90] max-h-[75dvh] flex flex-col rounded-3xl shadow-2xl overflow-hidden">
                <AIAssistant suggestions={GLOBAL_SUGGESTIONS} floating onClose={() => setFloatingAiOpen(false)} />
              </div>
            </ModalPortal>
          )}
        </div>
      )}
    </div>
  )
}
