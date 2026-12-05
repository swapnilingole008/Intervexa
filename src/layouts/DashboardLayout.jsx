import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import TopNavbar from '../components/TopNavbar.jsx'

export default function DashboardLayout() {
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('iv-sidebar-collapsed') === 'true')
  const [theme, setTheme] = useState(() => localStorage.getItem('iv-theme') || 'dark')
  const location = useLocation()
  const mainRef = useRef(null)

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
        <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto px-4 pt-5 pb-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1560px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
