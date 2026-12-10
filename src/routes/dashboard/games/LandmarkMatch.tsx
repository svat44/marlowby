import { useEffect, useMemo, useState } from 'react'
import type { GameProps } from './index'
import { blip } from './engine'
import './games.css'

/** Memory flip: match each city's postcard pair. Fewer moves and less time means more XP. */
const DECK = [
  { id: 'nyc', icon: '🗽', city: 'New York' },
  { id: 'sf', icon: '🌉', city: 'San Francisco' },
  { id: 'sea', icon: '☕', city: 'Seattle' },
  { id: 'nola', icon: '🎷', city: 'New Orleans' },
  { id: 'atx', icon: '🤠', city: 'Austin' },
  { id: 'mia', icon: '🌴', city: 'Miami' },
  { id: 'la', icon: '🎬', city: 'Los Angeles' },
  { id: 'bos', icon: '🦞', city: 'Boston' },
]

type Card = { key: number; id: string; icon: string; city: string }

export default function LandmarkMatch({ onFinish, onExit }: GameProps) {
  const cards = useMemo<Card[]>(() => {
    const all = DECK.flatMap((d, i) => [{ ...d, key: i * 2 }, { ...d, key: i * 2 + 1 }])
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] }
    return all
  }, [])
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<Set<string>>(new Set())
  const [moves, setMoves] = useState(0)
  const [startAt, setStartAt] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [last, setLast] = useState<string | null>(null)
  const done = found.size === DECK.length

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    const key = (e: KeyboardEvent) => { if (e.code === 'Escape') onExit() }
    window.addEventListener('keydown', key)
    return () => { window.clearInterval(id); window.removeEventListener('keydown', key) }
  }, [onExit])

  const secs = startAt ? Math.floor(((done ? endAt.current : now) - startAt) / 1000) : 0

  useEffect(() => {
    if (!done) return
    endAt.current = Date.now()
    blip(660, 0.1, 'square'); setTimeout(() => blip(880, 0.1, 'square'), 110); setTimeout(() => blip(1320, 0.2, 'square'), 220)
    const t = Math.floor((endAt.current - (startAt ?? endAt.current)) / 1000)
    const xp = Math.max(25, Math.min(120, 140 - (moves - DECK.length) * 6 - Math.max(0, t - 20)))
    const score = Math.max(0, 1000 - moves * 20 - t * 5)
    const id = window.setTimeout(() => onFinish(score, xp), 1400)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])

  const flip = (i: number) => {
    const c = cards[i]
    if (open.length === 2 || open.includes(i) || found.has(c.id)) return
    if (!startAt) setStartAt(Date.now())
    blip(420, 0.04, 'triangle')
    const next = [...open, i]
    setOpen(next)
    if (next.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = next.map((k) => cards[k])
      if (a.id === b.id) {
        setTimeout(() => { setFound((f) => new Set(f).add(a.id)); setOpen([]); setLast(a.city); blip(980, 0.09, 'square') }, 380)
      } else {
        setTimeout(() => setOpen([]), 850)
      }
    }
  }

  return (
    <div className="game game--match">
      <div className="match__bar">
        <span><b>{found.size}</b>/{DECK.length} pairs</span>
        <span className="match__last" aria-live="polite">{last ? `✓ ${last}` : 'Find the postcard pairs'}</span>
        <span><b>{moves}</b> moves · <b>{secs}</b>s</span>
      </div>
      <div className="match__grid">
        {cards.map((c, i) => {
          const up = open.includes(i) || found.has(c.id)
          return (
            <button
              key={c.key}
              type="button"
              className={`match__card${up ? ' is-up' : ''}${found.has(c.id) ? ' is-found' : ''}`}
              onClick={() => flip(i)}
              aria-label={up ? c.city : 'Hidden postcard'}
              style={{ ['--i' as string]: i }}
            >
              <span className="match__inner">
                <span className="match__back" aria-hidden>
                  <span className="match__m">M</span>
                </span>
                <span className="match__front" aria-hidden>
                  <span className="match__icon">{c.icon}</span>
                  <span className="match__city">{c.city}</span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {done && (
        <div className="game__overlay game__overlay--soft">
          <div className="game__card game__card--pop">
            <h3>Postcards complete!</h3>
            <p>{moves} moves in {secs}s</p>
          </div>
        </div>
      )}
    </div>
  )
}

const endAt = { current: 0 }
