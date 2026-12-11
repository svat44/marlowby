import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconClose } from '../../components/Icons'

type P = { className?: string }
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const IconLock = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none" /></svg>
)
export const IconPin = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
)
export const IconKey = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><circle cx="8" cy="15" r="4" /><path d="m11 12 8-8M16 7l2.5 2.5M14 9l2 2" /></svg>
)
export const IconBack = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
)
export const IconPlus = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M12 5v14M5 12h14" /></svg>
)
export const IconMinus = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M5 12h14" /></svg>
)
export const IconTrophy = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5" /></svg>
)
export const IconCopy = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></svg>
)
export const IconExternal = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></svg>
)
export const IconRefresh = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></svg>
)
export const IconHeart = ({ className }: P) => (
  <svg className={`marlowby-heart ${className ?? ''}`} viewBox="0 0 24 24" {...S}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
)
export const IconGamepad = ({ className }: P) => (
  <svg className={className} viewBox="0 0 24 24" {...S}><path d="M7 8h10a4 4 0 0 1 4 4v1.5a3.5 3.5 0 0 1-6.3 2.1L14 15h-4l-.7.6A3.5 3.5 0 0 1 3 13.5V12a4 4 0 0 1 4-4z" /><path d="M8 11v3M6.5 12.5h3" /><circle cx="15.5" cy="11.5" r=".8" fill="currentColor" /><circle cx="17.5" cy="13.5" r=".8" fill="currentColor" /></svg>
)

/** A ring that fills from 0 to 1. Purely visual: pair it with text. */
export function Ring({ value, size = 64, stroke = 6, className = '' }: { value: number; size?: number; stroke?: number; className?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg className={`ring ${className}`} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="ring__track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
      <circle className="ring__fill" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  )
}

export function Bar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <span className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span className="bar__fill" style={{ width: `${pct}%` }} />
    </span>
  )
}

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
      if (e.key === 'Escape') {
        // a game can claim Escape for its own pause menu
        if ((e.target as HTMLElement | null)?.closest?.('[data-own-escape]') || node?.querySelector('[data-own-escape="on"]')) return
        e.stopPropagation()
        closeRef.current()
        return
      }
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

/** A switch with a real checkbox underneath, so it works with a keyboard and a screen reader. */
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

/** Page header: the heading first, then real data and the lede below it. */
export function PageHead({ title, meta, children, actions }: { title: ReactNode; meta?: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="phead">
      <div className="phead__text">
        <h1 className="phead__title" tabIndex={-1} data-page-heading>{title}</h1>
        {meta && <p className="phead__meta">{meta}</p>}
        {children && <p className="phead__lede">{children}</p>}
      </div>
      {actions && <div className="phead__actions">{actions}</div>}
    </header>
  )
}

export const fmtDate = (t: number, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) => new Intl.DateTimeFormat('en-US', opts).format(t)

/** Fisher–Yates with an optional seed, so a daily pick shuffles the same way all day. */
export function shuffled<T>(list: readonly T[], seed?: number): T[] {
  const out = [...list]
  let s = seed ?? Math.floor(Math.random() * 2 ** 31)
  const rnd = () => {
    s = (s * 1103515245 + 12345) % 2 ** 31
    return s / 2 ** 31
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor((seed === undefined ? Math.random() : rnd()) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
