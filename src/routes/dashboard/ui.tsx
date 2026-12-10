import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconClose } from '../../components/Icons'

type P = { className?: string }

export const IconLock = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
)
export const IconStar = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.900 9.500l6.300-.9z" /></svg>
)
export const IconPin = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z" /><circle cx="12" cy="9.500" r="2.500" /></svg>
)

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/** Accessible modal: portal, Escape and backdrop close, focus trap, focus restored on close, body scroll locked. */
export function Modal({ onClose, title, children, className = '', wide, dark, hideTitle }: { onClose: () => void; title: string; children: ReactNode; className?: string; wide?: boolean; dark?: boolean; hideTitle?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const node = ref.current
    const first = node?.querySelector<HTMLElement>('[data-autofocus]') ?? node?.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? node)?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return }
      if (e.key !== 'Tab' || !node) return
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (!items.length) { e.preventDefault(); return }
      const a = items[0], z = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === a || document.activeElement === node)) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = overflow
      prev?.focus?.()
    }
  }, [])

  return createPortal(
    <div className="dmodal-root">
      <div className="dmodal__backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
        <div ref={ref} className={`dmodal${wide ? ' dmodal--wide' : ''}${dark ? ' dmodal--dark' : ''} ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
          <button type="button" className="dmodal__close" aria-label="Close" onClick={onClose}><IconClose className="dicon" /></button>
          <h2 id={titleId} className={hideTitle ? 'visually-hidden' : 'dmodal__title'}>{title}</h2>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Pretty switch. Real checkbox underneath, so it is keyboard and screen reader friendly. */
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = useId()
  return (
    <div className="dtoggle">
      <div className="dtoggle__text"><label htmlFor={id}>{label}</label>{hint && <p>{hint}</p>}</div>
      <span className="dtoggle__switch">
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="dtoggle__track" aria-hidden="true"><span className="dtoggle__thumb" /></span>
      </span>
    </div>
  )
}

export function SectionHead({ eyebrow, title, text }: { eyebrow?: string; title: string; text?: string }) {
  return (
    <div className="dsec-head">
      {eyebrow && <p className="dcard__eyebrow">{eyebrow}</p>}
      <h2 className="dcard__title">{title}</h2>
      {text && <p className="dcard__text">{text}</p>}
    </div>
  )
}
