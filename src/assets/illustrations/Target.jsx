export default function Target({ size = 84 }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-label="Target">
      <defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c4dff" /><stop offset="1" stopColor="#3b6bff" /></linearGradient></defs>
      <circle cx="46" cy="56" r="38" fill="url(#tg)" opacity=".35" />
      <circle cx="46" cy="56" r="36" fill="none" stroke="#7c5cff" strokeWidth="7" />
      <circle cx="46" cy="56" r="23" fill="none" stroke="#a78bfa" strokeWidth="7" />
      <circle cx="46" cy="56" r="9" fill="#c4b5fd" />
      <path d="M48 54L84 16" stroke="#e2e8ff" strokeWidth="4" strokeLinecap="round" />
      <path d="M78 12l12 2-2 12z" fill="#8b5cf6" />
    </svg>
  )
}
