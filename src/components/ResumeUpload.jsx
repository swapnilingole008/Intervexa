import { useRef, useState } from 'react'
import { FileText, UploadCloud, CheckCircle2, Check, X, Sparkles } from 'lucide-react'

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

export default function ResumeUpload({ file, onChange }) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [dragActive, setDragActive] = useState(false)

  const handleFile = (f) => {
    if (!f) return
    const err = validateResume(f)
    if (err) {
      setError(err)
    } else {
      setError('')
      onChange(f)
    }
  }

  return (
    <section className="card card-hover flex h-full flex-col justify-between p-5">
      {/* Header */}
      <div>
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
              <FileText size={19} />
            </span>
            <span>Upload Resume (Optional)</span>
          </h2>
          <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 text-[11px] font-medium text-purple-600">
            AI Customized
          </span>
        </div>

        {/* Drag and Drop Dropzone */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragActive(false)
            handleFile(e.dataTransfer.files?.[0])
          }}
          className={`group mt-4 flex min-h-[170px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
            dragActive
              ? 'border-purple-400 bg-purple-500/20 shadow-md'
              : file
              ? 'border-emerald-500/40 bg-emerald-950/15'
              : 'border-purple-400/30 bg-purple-950/10 hover:border-purple-400/70 hover:bg-purple-950/20'
          }`}
        >
          {file ? (
            <div className="flex flex-col items-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 shadow-md">
                <CheckCircle2 size={28} />
              </span>
              <p className="mt-2.5 font-bold text-sm text-white">{file.name}</p>
              <p className="text-xs text-slate-400">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for AI question generation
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
                Drag & drop your resume or <span className="text-purple-600 underline">browse</span>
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
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>

      {/* Footer Feedback */}
      <div className="mt-3 flex min-h-[26px] items-center justify-between text-xs">
        {error ? (
          <span className="flex items-center gap-1.5 font-medium text-rose-500">
            <X size={14} />
            {error}
          </span>
        ) : file ? (
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
              <Check size={14} strokeWidth={3} />
              Resume Parsed & Ready
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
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
            AI will tailor questions directly to your projects & tech stack
          </span>
        )}
      </div>
    </section>
  )
}
