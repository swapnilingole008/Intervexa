import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles, MessageSquare, BarChart3, Lightbulb, Trash2, X } from 'lucide-react'
import Robot from '../assets/illustrations/Robot.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api } from '../data/api.js'
import CopilotMarkdown from './CopilotMarkdown.jsx'

const iconMap = {
  MessageSquare,
  BarChart3,
  Lightbulb,
}

export default function AIAssistant({ suggestions = [], floating = false, onClose }) {
  const { user } = useAuth()
  const firstName = user?.first || user?.name?.split(' ')[0] || 'there'

  const [msgs, setMsgs] = useState([
    {
      from: 'ai',
      t: `Hi ${firstName}! I'm your AI Interview Copilot. Ask me for sample questions, mock tips, or feedback on your resume.`,
      time: 'Just now',
    },
  ])
  const [text, setText] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const chatScrollRef = useRef(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [msgs, isTyping])

  const send = async (override) => {
    const val = (override ?? text).trim()
    if (!val) return

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setMsgs((prev) => [...prev, { from: 'me', t: val, time: now }])
    setText('')
    setIsTyping(true)

    try {
      const res = await api.askAssistant(val)
      setMsgs((prev) => [...prev, { from: 'ai', t: res.reply, time: now }])
    } catch {
      setMsgs((prev) => [
        ...prev,
        { from: 'ai', t: 'Unable to reach AI Copilot right now. Please try again.', time: now },
      ])
    } finally {
      setIsTyping(false)
    }
  }

  return (
    <section
      className={`card flex flex-col overflow-hidden p-4 ${
        floating
          ? 'h-[65dvh] max-h-[560px] min-h-[380px] rounded-3xl border shadow-2xl'
          : 'card-hover h-full max-h-[760px] min-h-[520px]'
      }`}
      style={floating ? { backgroundColor: 'var(--side)', borderColor: 'var(--card-border)' } : {}}
    >
      <div className="flex items-center justify-between border-b border-purple-500/10 pb-3">
        <div className="flex items-center gap-2">
          <span
            className="grid h-8 w-8 place-items-center rounded-lg border"
            style={{
              background: 'var(--tile-bg)',
              borderColor: 'var(--tile-border)',
              color: 'var(--tile-text)',
            }}
          >
            <Sparkles size={18} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-white">AI Assistant</h2>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Online &amp; Ready</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {msgs.length > 0 && (
            <button
              onClick={() => setMsgs([])}
              title="Clear Chat"
              className="text-slate-400 hover:text-rose-400 transition-colors p-1"
            >
              <Trash2 size={15} />
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="Close Assistant"
              className="text-slate-400 hover:text-white transition-colors p-1"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div ref={chatScrollRef} className="my-2 flex min-h-0 flex-1 flex-col overflow-y-auto pr-1">
        {msgs.length === 0 ? (
          <div className="my-auto flex flex-col items-center text-center p-3">
            <Robot size={90} className="opacity-90" />
            <p className="mt-2 text-xs font-medium text-slate-400">
              How can I assist your interview prep today?
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 py-1">
            {msgs.map((m, i) => (
              <div
                key={i}
                className={`flex flex-col max-w-[90%] text-xs ${
                  m.from === 'me' ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div
                  className={`rounded-2xl px-3.5 py-2.5 shadow-sm leading-relaxed border ${
                    m.from === 'me'
                      ? 'btn-grad keep-white text-white rounded-br-none border-transparent whitespace-pre-line'
                      : 'rounded-bl-none w-full'
                  }`}
                  style={
                    m.from !== 'me'
                      ? {
                          background: 'var(--ai-msg-bg)',
                          borderColor: 'var(--ai-msg-border)',
                          color: 'var(--ai-msg-text)',
                        }
                      : { color: '#ffffff' }
                  }
                >
                  {m.from === 'me' ? m.t : <CopilotMarkdown content={m.t} />}
                </div>
                {m.time && <span className="mt-1 text-[10px] text-slate-400 px-1">{m.time}</span>}
              </div>
            ))}
            {isTyping && (
              <div
                className="flex items-center gap-1.5 self-start rounded-full border px-3 py-1.5 text-xs"
                style={{
                  background: 'var(--ai-msg-bg)',
                  borderColor: 'var(--ai-msg-border)',
                  color: 'var(--tile-text)',
                }}
              >
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-500" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-500 [animation-delay:0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-500 [animation-delay:0.4s]" />
              </div>
            )}
          </div>
        )}

        <div className="mt-auto pt-2 flex flex-col gap-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Suggested Prompts
          </div>
          {suggestions.map(({ text: s, icon }) => {
            const I = iconMap[icon] || MessageSquare
            return (
              <button
                key={s}
                onClick={() => send(s)}
                className="btn-ghost flex items-center gap-2 rounded-xl px-3 py-1.5 text-left text-[11px] transition-all"
              >
                <I size={13} className="shrink-0 text-purple-500" />
                <span className="truncate">{s}</span>
              </button>
            )
          })}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        className="mt-2 flex items-center gap-2 rounded-xl border p-1.5 pl-3 transition-colors focus-within:border-purple-400"
        style={{
          background: 'var(--input-bg)',
          borderColor: 'var(--input-border)',
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask AI anything..."
          className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
          style={{ color: 'var(--input-text)' }}
        />
        <button
          type="submit"
          disabled={!text.trim()}
          aria-label="Send Message"
          className="btn-grad grid h-8 w-8 shrink-0 place-items-center rounded-lg disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send size={14} className="text-white" />
        </button>
      </form>
    </section>
  )
}
