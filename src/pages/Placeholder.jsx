import { useParams, Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'

export default function Placeholder({ title }) {
  const { slug } = useParams()
  const name = title || (slug || '').split('-').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : '')).join(' ')

  return (
    <div className="card card-hover mx-auto mt-12 max-w-xl p-8 text-center">
      <div
        className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border"
        style={{
          background: 'var(--tile-bg)',
          borderColor: 'var(--tile-border)',
          color: 'var(--tile-text)',
        }}
      >
        <ShieldCheck size={28} />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-white">{name}</h1>
      <p className="mt-2 text-xs text-slate-400">
        Your Intervexa AI workspace is connected to the Spring Boot &amp; MySQL backend.
      </p>
      <Link
        to="/dashboard"
        className="btn-grad mt-6 inline-block rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-lg"
      >
        Back to Dashboard
      </Link>
    </div>
  )
}
