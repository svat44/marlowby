import { useState, type MouseEvent, type ReactNode } from 'react'
import { setSound, soundOn } from '../store'

/** A card centred over the game: the start screen, the pause menu, a round summary. */
export function GameCard({ title, emoji, children, soft }: { title: string; emoji?: string; children: ReactNode; soft?: boolean }) {
  return (
    <div className={`game__overlay${soft ? ' game__overlay--soft' : ''}`}>
      <div className="game__card" role="group" aria-label={title}>
        {emoji && <span className="game__emoji" aria-hidden="true">{emoji}</span>}
        <h3 className="game__title">{title}</h3>
        {children}
      </div>
    </div>
  )
}

export function Keys({ keys }: { keys: [string, string][] }) {
  return (
    <ul className="game__keys">
      {keys.map(([k, what]) => <li key={what}><kbd>{k}</kbd> {what}</li>)}
    </ul>
  )
}

export function Intro({ title, emoji, children, keys, best, unit, onStart, label = 'Start' }: {
  title: string
  emoji: string
  children: ReactNode
  keys?: [string, string][]
  best: number
  unit: string
  onStart: () => void
  label?: string
}) {
  return (
    <GameCard title={title} emoji={emoji}>
      <div className="game__lede">{children}</div>
      {keys && <Keys keys={keys} />}
      <p className="game__bestline">{best ? `Your best: ${best.toLocaleString()} ${unit}` : 'No score yet. Set the bar.'}</p>
      <button type="button" className="game__btn" autoFocus onClick={onStart}>{label}</button>
    </GameCard>
  )
}

export function Paused({ onResume, onEnd, note }: { onResume: () => void; onEnd: () => void; note?: string }) {
  return (
    <GameCard title="Paused" soft>
      <p className="game__lede">{note ?? 'Take your time. Press P or Esc to carry on.'}</p>
      <button type="button" className="game__btn" autoFocus onClick={onResume}>Resume</button>
      <button type="button" className="game__btn game__btn--quiet" onClick={onEnd}>End run and keep score</button>
    </GameCard>
  )
}

/** Pause and sound buttons. They don't take focus on click, so Space keeps flying the taxi. */
export function Tools({ onPause }: { onPause?: () => void }) {
  const [on, setOn] = useState(soundOn)
  const keep = (e: MouseEvent) => e.preventDefault()
  return (
    <div className="game__tools">
      {onPause && (
        <button type="button" className="game__tool" aria-label="Pause" onMouseDown={keep} onClick={onPause}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="4" width="3.5" height="12" rx="1" /><rect x="11.5" y="4" width="3.5" height="12" rx="1" /></svg>
        </button>
      )}
      <button type="button" className="game__tool" aria-label="Sound" aria-pressed={on} onMouseDown={keep} onClick={() => { setSound(!on); setOn(!on) }}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 8h3l4-3.5v11L6 12H3z" />
          {on
            ? <path d="M13 7.2a4 4 0 0 1 0 5.6M15.2 5a7 7 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            : <path d="M13 7.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
        </svg>
      </button>
    </div>
  )
}

/** A short announcement that slides in and out, e.g. "Now entering Brooklyn". */
export function Banner({ banner }: { banner: { text: string; k: number; tone?: 'warn' } | null }) {
  if (!banner) return null
  return <p key={banner.k} className={`game__banner${banner.tone === 'warn' ? ' game__banner--warn' : ''}`} aria-hidden="true">{banner.text}</p>
}

/** Screen-reader updates for things only drawn on the canvas. */
export function Live({ text }: { text: string }) {
  return <p className="visually-hidden" aria-live="polite" aria-atomic="true">{text}</p>
}
