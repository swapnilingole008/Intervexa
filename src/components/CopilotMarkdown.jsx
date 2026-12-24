import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-purple-500/25 bg-[#0b1024] shadow-inner" style={{ backgroundColor: '#0b1024', color: '#f8fafc' }}>
      <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-3 py-1.5 text-[10px]">
        <span className="keep-white font-mono font-bold uppercase tracking-wider" style={{ color: '#c4b5fd' }}>
          {lang || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="keep-white inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-semibold hover:bg-white/20 transition-colors"
          style={{ color: copied ? '#34d399' : '#f1f5f9' }}
        >
          {copied ? <Check size={11} style={{ color: '#34d399' }} /> : <Copy size={11} style={{ color: '#f1f5f9' }} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre
        className="keep-white overflow-x-auto p-3 font-mono text-[11px] leading-relaxed whitespace-pre"
        style={{ color: '#f8fafc', backgroundColor: '#0b1024' }}
      >
        <code className="keep-white" style={{ color: '#f8fafc' }}>{code}</code>
      </pre>
    </div>
  )
}

function renderInline(text, keyPrefix) {
  // Parse **bold** and `inline code` cleanly
  const parts = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIndex = 0
  let match
  let idx = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={`${keyPrefix}-t-${idx++}`}>{text.slice(lastIndex, match.index)}</span>)
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-bold text-white">
          {token.slice(2, -2)}
        </strong>
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded border border-purple-500/25 bg-purple-500/15 px-1.5 py-0.5 font-mono text-[11px] text-purple-300"
        >
          {token.slice(1, -1)}
        </code>
      )
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    parts.push(<span key={`${keyPrefix}-e-${idx}`}>{text.slice(lastIndex)}</span>)
  }
  return parts
}

function renderProseBlock(block, keyPrefix) {
  const lines = block.split('\n')
  const elements = []
  let listItems = []
  let listType = null

  const flushList = () => {
    if (listItems.length === 0) return
    if (listType === 'ol') {
      elements.push(
        <ol key={`${keyPrefix}-ol-${elements.length}`} className="my-1.5 list-decimal space-y-1 pl-4">
          {listItems.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderInline(item, `${keyPrefix}-oli-${elements.length}-${i}`)}
            </li>
          ))}
        </ol>
      )
    } else {
      elements.push(
        <ul key={`${keyPrefix}-ul-${elements.length}`} className="my-1.5 list-disc space-y-1 pl-4">
          {listItems.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderInline(item, `${keyPrefix}-uli-${elements.length}-${i}`)}
            </li>
          ))}
        </ul>
      )
    }
    listItems = []
    listType = null
  }

  lines.forEach((rawLine, i) => {
    const line = rawLine.trim()
    if (!line) {
      flushList()
      return
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      flushList()
      elements.push(
        <h4
          key={`${keyPrefix}-h-${i}`}
          className="mt-2.5 mb-1 text-[11px] font-black uppercase tracking-wider text-purple-400 first:mt-0"
        >
          {renderInline(headingMatch[2], `${keyPrefix}-hi-${i}`)}
        </h4>
      )
      return
    }

    const ulMatch = line.match(/^[-*•]\s+(.+)$/)
    if (ulMatch) {
      if (listType === 'ol') flushList()
      listType = 'ul'
      listItems.push(ulMatch[1])
      return
    }

    const olMatch = line.match(/^\d+[.)]\s+(.+)$/)
    if (olMatch) {
      if (listType === 'ul') flushList()
      listType = 'ol'
      listItems.push(olMatch[1])
      return
    }

    flushList()
    elements.push(
      <p key={`${keyPrefix}-p-${i}`} className="my-1 leading-relaxed first:mt-0 last:mb-0">
        {renderInline(line, `${keyPrefix}-pi-${i}`)}
      </p>
    )
  })

  flushList()
  return elements
}

export default function CopilotMarkdown({ content }) {
  if (!content) return null

  const segments = []
  const fenceRegex = /```([a-zA-Z0-9_+#-]*)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'prose', text: content.slice(lastIndex, match.index) })
    }
    segments.push({ type: 'code', lang: match[1] || 'code', code: match[2].replace(/\n$/, '') })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < content.length) {
    const rest = content.slice(lastIndex)
    const openFence = rest.match(/^([\s\S]*?)```([a-zA-Z0-9_+#-]*)\n([\s\S]+)$/)
    if (openFence) {
      if (openFence[1].trim()) segments.push({ type: 'prose', text: openFence[1] })
      segments.push({ type: 'code', lang: openFence[2] || 'code', code: openFence[3].replace(/\n$/, '') })
    } else {
      segments.push({ type: 'prose', text: rest })
    }
  }

  return (
    <div className="space-y-1 text-xs leading-relaxed break-words">
      {segments.map((seg, idx) =>
        seg.type === 'code' ? (
          <CodeBlock key={`seg-${idx}`} lang={seg.lang} code={seg.code} />
        ) : (
          <div key={`seg-${idx}`}>{renderProseBlock(seg.text, `seg-${idx}`)}</div>
        )
      )}
    </div>
  )
}
