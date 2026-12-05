import { useEffect, useRef, useState } from 'react'
import { Building2, ChevronDown, Check } from 'lucide-react'
import { api } from '../data/api.js'

export function CompanyLogo({ name, color, size = 30 }) {
  if (name === 'Google') {
    return (
      <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Google" className="shrink-0">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6z" />
        <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
      </svg>
    )
  }
  return (
    <span
      className="grid shrink-0 place-items-center rounded-lg text-xs font-bold text-white shadow-sm"
      style={{ width: size, height: size, background: color || '#3b6bff' }}
    >
      {name?.[0] || 'C'}
    </span>
  )
}

export default function CompanySelector({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const [companies, setCompanies] = useState([])
  const ref = useRef(null)

  useEffect(() => {
    api
      .getCompanies()
      .then((list) => {
        if (Array.isArray(list)) setCompanies(list)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const currentCompany = companies.find((x) => x.name === value)

  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2.5 text-base font-bold text-white">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl border"
            style={{
              background: 'var(--tile-bg)',
              borderColor: 'var(--tile-border)',
              color: 'var(--tile-text)',
            }}
          >
            <Building2 size={19} />
          </span>
          <span>Target Company Style</span>
        </h2>
        <span className="text-xs font-medium text-slate-400">Calibrates question pool</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div ref={ref} className="relative w-full sm:w-[260px]">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="opt flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm"
          >
            <div className="flex items-center gap-3">
              <CompanyLogo name={value} color={currentCompany?.color} size={26} />
              <span>{value}</span>
            </div>
            <ChevronDown
              size={18}
              className={`text-slate-400 transition-transform duration-200 ${
                open ? 'rotate-180 text-purple-600' : ''
              }`}
            />
          </button>

          {open && (
            <ul
              role="listbox"
              className="card absolute left-0 top-full z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl p-1.5 shadow-2xl backdrop-blur-2xl"
            >
              {companies.map((c) => (
                <li key={c.name}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={c.name === value}
                    onClick={() => {
                      onChange(c.name)
                      setOpen(false)
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                      c.name === value
                        ? 'bg-purple-600/20 text-purple-600 font-bold'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <CompanyLogo name={c.name} color={c.color} size={22} />
                      <span>{c.name}</span>
                    </div>
                    {c.name === value && <Check size={14} className="text-purple-600" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {companies.slice(0, 4).map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => onChange(c.name)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                c.name === value ? 'bg-purple-600 text-white shadow-md' : 'btn-ghost'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
