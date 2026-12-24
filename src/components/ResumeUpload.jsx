import { useRef, useState } from 'react'
import { FileText, UploadCloud, CheckCircle2, Check, X, Sparkles, Loader2, AlertCircle } from 'lucide-react'

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_EXT = ['pdf', 'docx']

export function validateResume(file) {
  if (!file) return null
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!ALLOWED_EXT.includes(ext)) {
    return 'Unsupported format. Please upload a PDF or DOCX file.'
  }
  if (file.size > MAX_BYTES) {
    return 'File size exceeds 5MB limit.'
  }
  return null
}

export default function ResumeUpload({ file, onChange, processing = false, parsed = false, errorMsg = '' }) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [dragActive, setDragActive] = useState(false)

  const activeError = error || errorMsg

  const handleFile = (f) => {
    if (!f || processing) return
    const err = validateResume(f)
    if (err) {
      setError(err)
    } else {
      setError('')
      onChange(f)
    }
  }

  const dropzoneStateClass = dragActive
    ? 'border-purple-400 bg-purple-500/20 shadow-md'
    : processing
    ? 'border-indigo-400/60 bg-indigo-500/10 cursor-wait'
    : activeError && file
    ? 'border-rose-500/50 bg-rose-500/10'
    : file && parsed
    ? 'border-emerald-500/40 bg-emerald-950/15'
    : 'border-purple-400/30 bg-purple-950/10 hover:border-purple-400/70 hover:bg-purple-950/20'

  return (
    <section className="card card-hover flex h-full flex-col justify-between p-5">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-white">
            <span
              className="grid h-9 w-9 place-items-center rounded-xl border"
              style={{
                background: 'var(--tile-bg)',
                borderColor: 'var(--tile-border)',
                color: 'var(--tile-text)',
              }}
            >
              <FileText size={19} />
            </span>
            <span>Upload Resume (Optional)</span>
          </h2>
          <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 text-[11px] font-medium text-purple-600">
            {processing ? 'Processing...' : parsed ? 'Resume RAG Active' : 'AI Customized'}
          </span>
        </div>

        {/* Drag and Drop Dropzone */}
        <div
          role="button"
          tabIndex={processing ? -1 : 0}
          onClick={() => !processing && inputRef.current?.click()}
          onKeyDown={(e) => !processing && (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            if (!processing) setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragActive(false)
            handleFile(e.dataTransfer.files?.[0])
          }}
          className={`group mt-4 flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all ${dropzoneStateClass}`}
        >
          {processing && file ? (
            <div className="flex flex-col items-center gap-1">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shadow-md">
                <Loader2 size={26} className="animate-spin" />
              </span>
              <p className="mt-2 font-bold text-sm text-white">{file.name}</p>
              <p className="text-xs font-medium text-indigo-400">
                Extracting text, skills &amp; projects from your resume...
              </p>
              <p className="text-[11px] text-slate-400">
                Start Interview is paused until analysis completes
              </p>
            </div>
          ) : file && parsed ? (
            <div className="flex flex-col items-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 shadow-md">
                <CheckCircle2 size={28} />
              </span>
              <p className="mt-2.5 font-bold text-sm text-white">{file.name}</p>
              <p className="text-xs text-slate-400">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for resume-based interview
              </p>
            </div>
          ) : file && activeError ? (
            <div className="flex flex-col items-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-rose-500/20 text-rose-500 border border-rose-500/30 shadow-md">
                <AlertCircle size={26} />
              </span>
              <p className="mt-2.5 font-bold text-sm text-white">{file.name}</p>
              <p className="text-xs text-rose-400">
                Could not process this file — click to retry or remove it
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div
                className="grid h-12 w-12 place-items-center rounded-full border transition-transform duration-200 group-hover:scale-110"
                style={{
                  background: 'var(--tile-bg)',
                  borderColor: 'var(--tile-border)',
                  color: 'var(--tile-text)',
                }}
              >
                <UploadCloud size={26} />
              </div>
              <p className="mt-2.5 text-sm font-semibold text-white">
                Drag &amp; drop your resume or <span className="text-purple-600 underline">browse</span>
              </p>
              <p className="mt-1 text-xs text-slate-400">
                PDF or DOCX format (Maximum file size 5MB)
              </p>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx"
            disabled={processing}
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>

      {/* Footer Feedback */}
      <div className="mt-3 flex min-h-[26px] items-center justify-between text-xs gap-2">
        {processing ? (
          <span className="flex items-center gap-1.5 font-semibold text-indigo-400">
            <Loader2 size={13} className="animate-spin" />
            Parsing &amp; indexing resume chunks...
          </span>
        ) : activeError ? (
          <div className="flex w-full items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium text-rose-500">
              <X size={14} className="shrink-0" />
              <span className="truncate">{activeError}</span>
            </span>
            {file && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setError('')
                  onChange(null)
                }}
                className="shrink-0 text-xs font-semibold text-rose-500 hover:text-rose-600 hover:underline"
              >
                Remove file
              </button>
            )}
          </div>
        ) : file && parsed ? (
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
              <Check size={14} strokeWidth={3} />
              Resume Parsed &amp; Ready
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setError('')
                onChange(null)
              }}
              className="text-xs font-semibold text-rose-500 hover:text-rose-600 hover:underline"
            >
              Remove file
            </button>
          </div>
        ) : (
          <span className="flex items-center gap-1.5 text-slate-400">
            <Sparkles size={13} className="text-purple-500" />
            AI will tailor questions directly to your projects &amp; tech stack
          </span>
        )}
      </div>
    </section>
  )
}
