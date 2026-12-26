import { createPortal } from 'react-dom'

/**
 * Renders modals directly inside document.body so parent `space-y-*` margins,
 * `overflow-hidden`, `transform`, or `backdrop-filter` stacking contexts
 * never clip or shift the full-screen backdrop blur.
 */
export default function ModalPortal({ children }) {
  if (typeof document === 'undefined') return children
  return createPortal(children, document.body)
}
