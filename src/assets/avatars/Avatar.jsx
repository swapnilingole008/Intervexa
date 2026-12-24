import { useAuth } from '../../context/AuthContext.jsx'

export default function Avatar({ size = 44, src, className = '' }) {
  const { user } = useAuth()
  const photo = src !== undefined ? src : (user?.avatarUrl || '')

  if (photo) {
    return (
      <img
        src={photo}
        alt={user?.name || 'Profile photo'}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover ring-2 ring-white/20 bg-slate-800 shrink-0 ${className}`}
      />
    )
  }

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`rounded-full ring-2 ring-white/20 bg-slate-300 shrink-0 ${className}`}
      aria-label={user?.name || 'Candidate avatar'}
    >
      <rect width="64" height="64" fill="#cfd8e8" />
      <path d="M8 64c2-14 12-18 24-18s22 4 24 18z" fill="#243b6b" />
      <rect x="27" y="38" width="10" height="9" fill="#b9805a" />
      <ellipse cx="32" cy="27" rx="12" ry="14" fill="#c98e66" />
      <path d="M19 25c0-12 8-15 14-15s12 4 12 14c-3-5-7-7-12-7s-10 2-14 8z" fill="#1b1410" />
      <circle cx="27" cy="28" r="1.4" fill="#1b1410" />
      <circle cx="37" cy="28" r="1.4" fill="#1b1410" />
      <path d="M28 35q4 3 8 0" stroke="#7a3f2b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}
