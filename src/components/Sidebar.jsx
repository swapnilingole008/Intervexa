import { NavLink } from 'react-router-dom'
import * as Icons from 'lucide-react'
import { X, PanelLeftClose, PanelLeftOpen, Crown } from 'lucide-react'
import Logo, { LogoMark } from './Logo.jsx'
import UpgradeCard from './UpgradeCard.jsx'
import { navMain } from '../data/navConfig.js'

function Item({ item, onNavigate, collapsed }) {
  const Icon = Icons[item.icon] || Icons.CircleDot
  return (
    <NavLink
      to={item.to}
      end={item.to === '/dashboard'}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        `group relative flex items-center rounded-xl py-2.5 text-xs font-semibold transition-all duration-200 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
        } ${
          isActive
            ? 'btn-grad text-white shadow-md'
            : 'text-slate-400 hover:bg-purple-500/10 hover:text-purple-600'
        }`
      }
    >
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <Icon
          size={18}
          strokeWidth={2}
          className="shrink-0 transition-transform duration-200 group-hover:scale-110"
        />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </div>

      {!collapsed && item.badge && (
        <span className="rounded-full border border-purple-500/30 bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-600 shadow-sm">
          {item.badge}
        </span>
      )}
    </NavLink>
  )
}

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col border-r pb-4 pt-5 transition-all duration-300 ease-in-out lg:static lg:translate-x-0 ${
          collapsed ? 'w-[78px] px-2.5' : 'w-[260px] px-4'
        } ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{
          background: 'var(--side)',
          borderColor: 'var(--side-border)',
        }}
      >
        {/* Brand Logo & Collapse / Close Controls */}
        <div className={`mb-6 flex items-center px-1 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          {collapsed ? <LogoMark size={36} /> : <Logo />}

          <button
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:text-white lg:hidden"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>

          {!collapsed && (
            <button
              onClick={onToggleCollapse}
              title="Minimize sidebar"
              aria-label="Minimize sidebar"
              className="hidden lg:grid h-8 w-8 place-items-center rounded-lg border border-purple-500/20 bg-purple-500/10 text-slate-400 hover:text-purple-500 transition-colors"
            >
              <PanelLeftClose size={16} />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <div className="mb-4 hidden lg:flex justify-center">
            <button
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="grid h-8 w-10 place-items-center rounded-lg border border-purple-500/20 bg-purple-500/10 text-slate-400 hover:text-purple-500 transition-colors"
            >
              <PanelLeftOpen size={16} />
            </button>
          </div>
        )}

        {/* Primary Navigation */}
        <div className="flex-1 overflow-y-auto pr-0.5">
          {!collapsed && (
            <div className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Platform Menu
            </div>
          )}
          <nav className="flex flex-col gap-1">
            {navMain.map((i) => (
              <Item key={i.to} item={i} onNavigate={onClose} collapsed={collapsed} />
            ))}
          </nav>
        </div>

        {/* Upgrade to Pro at Bottom */}
        <div className="mt-auto pt-3">
          {collapsed ? (
            <div
              title="Upgrade to Pro"
              className="mx-auto grid h-10 w-10 place-items-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400"
            >
              <Crown size={18} className="fill-amber-400" />
            </div>
          ) : (
            <UpgradeCard />
          )}
        </div>
      </aside>
    </>
  )
}
