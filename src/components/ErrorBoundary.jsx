import React from 'react'
import { AlertTriangle, RotateCcw, Home } from 'lucide-react'
import { Link } from 'react-router-dom'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Intervexa UI Error Caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center">
          <div className="card max-w-md rounded-3xl p-8 border-rose-500/20">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
              <AlertTriangle size={28} />
            </span>
            <h2 className="mt-4 text-lg font-bold text-white">Something went wrong</h2>
            <p className="mt-2 text-xs text-slate-400">
              An unexpected display issue occurred in this section. You can reload this view or return to the main dashboard.
            </p>
            {this.state.error?.message && (
              <pre className="mt-3 overflow-x-auto rounded-xl bg-black/40 p-2 text-[10px] text-rose-300 font-mono text-left">
                {this.state.error.message}
              </pre>
            )}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null })
                  window.location.reload()
                }}
                className="btn-grad flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                <RotateCcw size={14} />
                <span>Reload Page</span>
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false, error: null })}
                className="btn-ghost flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Home size={14} />
                <span>Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
