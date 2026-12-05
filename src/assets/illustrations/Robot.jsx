// Inline SVG AI robot (no external image needed). `laptop` adds the laptop + desk scene used in the hero.
export default function Robot({ size = 120, laptop = false, className = '' }) {
  const id = laptop ? 'rbL' : 'rbS'
  return (
    <svg viewBox="0 0 300 260" width={size} height={size * (260 / 300)} className={className} aria-label="AI robot">
      <defs>
        <radialGradient id={id + 'g'} cx=".5" cy=".4" r=".7"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#b9c8f5" /></radialGradient>
        <linearGradient id={id + 'b'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4f7cff" /><stop offset="1" stopColor="#7c3cf5" /></linearGradient>
        <filter id={id + 'f'}><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <ellipse cx="150" cy="130" rx="120" ry="100" fill="#3b6bff" opacity=".28" filter={`url(#${id}f)`} />
      {/* headphones */}
      <path d="M78 92c0-48 30-72 72-72s72 24 72 72" fill="none" stroke="#dfe7ff" strokeWidth="7" strokeLinecap="round" />
      <rect x="64" y="84" width="22" height="42" rx="10" fill={`url(#${id}b)`} />
      <rect x="214" y="84" width="22" height="42" rx="10" fill={`url(#${id}b)`} />
      {/* head */}
      <rect x="82" y="40" width="136" height="104" rx="46" fill={`url(#${id}g)`} />
      <rect x="98" y="62" width="104" height="60" rx="28" fill="#060b26" />
      <rect x="98" y="62" width="104" height="60" rx="28" fill="none" stroke="#3b6bff" strokeWidth="2" opacity=".7" />
      <ellipse cx="127" cy="92" rx="9" ry="11" fill="none" stroke="#22d3ee" strokeWidth="5" />
      <ellipse cx="173" cy="92" rx="9" ry="11" fill="none" stroke="#22d3ee" strokeWidth="5" />
      <path d="M140 108q10 6 20 0" stroke="#22d3ee" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* body */}
      <path d="M96 150c0-10 24-14 54-14s54 4 54 14v50c0 10-24 14-54 14s-54-4-54-14z" fill={`url(#${id}g)`} />
      <path d="M130 160l20 8 20-8" stroke="#4f7cff" strokeWidth="4" fill="none" strokeLinecap="round" />
      {laptop && (
        <g>
          <path d="M44 232l30-88h152l30 88z" fill="#0b1550" stroke="#4f7cff" strokeWidth="2" />
          <path d="M150 168l5 14 14 5-14 5-5 14-5-14-14-5 14-5z" fill="#3b9bff" />
          <rect x="30" y="230" width="240" height="10" rx="5" fill="#16227a" />
          <ellipse cx="150" cy="248" rx="140" ry="6" fill="#3b6bff" opacity=".5" filter={`url(#${id}f)`} />
          <ellipse cx="106" cy="204" rx="16" ry="9" fill="#eaf0ff" />
          <ellipse cx="194" cy="204" rx="16" ry="9" fill="#eaf0ff" />
        </g>
      )}
    </svg>
  )
}
