import { useEffect, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { GameProps } from './index'
import { getStore } from '../store'
import { photo } from '../guides'
import { shuffled } from '../ui'
import { sfx, useAutoPause, useGameKeys } from './engine'
import { Banner, GameCard, Intro, Live, Paused, Tools } from './GameUI'
import './games.css'

/*
 * Postcard Pairs: three rounds of memory (6, 8, then 10 pairs). Matches in a row build a streak worth
 * up to 500 a pair; each round adds stars for few moves and a bonus for speed. One peek per round.
 */
type Face = { id: string; name: string; img?: string; emoji?: string; tint: string }
const FACES: Face[] = [
  { id: 'boston', name: 'Boston', img: photo('boston', 480), tint: '#2f6b4f' },
  { id: 'new-orleans', name: 'New Orleans', img: photo('new-orleans', 480), tint: '#6b3f6e' },
  { id: 'chicago', name: 'Chicago', img: photo('chicago', 480), tint: '#3d6f8a' },
  { id: 'austin', name: 'Austin', img: photo('austin', 480), tint: '#b5482f' },
  { id: 'seattle', name: 'Seattle', img: photo('seattle', 480), tint: '#2f5a5e' },
  { id: 'santa-fe', name: 'Santa Fe', img: photo('santa-fe', 480), tint: '#a8642e' },
  { id: 'new-york', name: 'New York', emoji: '🗽', tint: '#3d6f8a' },
  { id: 'san-francisco', name: 'San Francisco', emoji: '🌉', tint: '#b5482f' },
  { id: 'nashville', name: 'Nashville', emoji: '🎸', tint: '#8a6a10' },
  { id: 'miami', name: 'Miami', emoji: '🌴', tint: '#2f7a72' },
]
const LEVELS = [
  { pairs: 6, cols: 4 },
  { pairs: 8, cols: 4 },
  { pairs: 10, cols: 5 },
]
type Card = { key: string; face: Face; up: boolean; found: boolean }
type Summary = { stars: number; pairsPts: number; starBonus: number; timeBonus: number; moves: number; secs: number }
type Phase = 'ready' | 'play' | 'paused' | 'between'

const deal = (level: number, round: number): Card[] => {
  const faces = shuffled(FACES).slice(0, LEVELS[level].pairs)
  return shuffled([...faces, ...faces]).map((face, i) => ({ key: `${round}-${i}`, face, up: false, found: false }))
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const xpFor = (s: number) => (s > 0 ? Math.min(130, 10 + Math.floor(s / 30)) : 0)

export default function LandmarkMatch({ onFinish }: GameProps) {
  const best = getStore().best.match ?? 0
  const [, render] = useReducer((n: number) => n + 1, 0)
  const [g] = useState(() => ({
    phase: 'ready' as Phase,
    level: 0,
    deals: 0,
    cards: deal(0, 0),
    open: [] as number[],
    moves: 0,
    streak: 0,
    score: 0,
    levelPts: 0,
    secs: 0,
    peekUsed: false,
    peeking: false,
    cursor: 0,
    summary: null as Summary | null,
    finished: false,
  }))
  const [banner, setBanner] = useState<{ text: string; k: number } | null>(null)
  const [live, setLive] = useState('')
  const hideRef = useRef(0)
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    FACES.forEach((f) => {
      if (f.img) new Image().src = f.img
    })
    const id = window.setInterval(() => {
      if (g.phase === 'play' && !document.hidden) {
        g.secs++
        render()
      }
    }, 1000)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(hideRef.current)
    }
  }, [g])

  const focusCard = (i: number) => requestAnimationFrame(() => cardRefs.current[i]?.focus())
  const start = () => {
    g.phase = 'play'
    render()
    focusCard(0)
  }
  const pause = () => {
    if (g.phase !== 'play') return
    g.phase = 'paused'
    render()
  }
  const resume = () => {
    if (g.phase !== 'paused') return
    g.phase = 'play'
    render()
    focusCard(g.cursor)
  }
  const finish = () => {
    if (g.finished) return
    g.finished = true
    onFinish(g.score, xpFor(g.score))
  }

  useAutoPause(pause)
  useGameKeys((e) => {
    if (e.code === 'KeyP' || e.key === 'Escape') {
      if (g.phase === 'play') { e.preventDefault(); pause() }
      else if (g.phase === 'paused') { e.preventDefault(); resume() }
    }
  })

  const completeLevel = () => {
    const lv = LEVELS[g.level]
    const stars = g.moves <= lv.pairs + 2 ? 3 : g.moves <= Math.round(lv.pairs * 1.6) + 2 ? 2 : 1
    const starBonus = stars * 150
    const timeBonus = Math.max(0, Math.round((lv.pairs * 7 - g.secs) * 10))
    g.score += starBonus + timeBonus
    g.summary = { stars, pairsPts: g.levelPts, starBonus, timeBonus, moves: g.moves, secs: g.secs }
    g.phase = 'between'
    sfx.win()
    setLive(`Round ${g.level + 1} complete with ${stars} of 3 stars. Score ${g.score}.`)
    render()
    if (g.level === LEVELS.length - 1) window.setTimeout(finish, 1600)
  }

  const nextLevel = () => {
    g.level++
    g.deals++
    g.cards = deal(g.level, g.deals)
    g.open = []
    g.moves = 0
    g.streak = 0
    g.levelPts = 0
    g.secs = 0
    g.peekUsed = false
    g.cursor = 0
    g.summary = null
    g.phase = 'play'
    render()
    focusCard(0)
  }

  const flip = (i: number) => {
    if (g.phase !== 'play' || g.peeking) return
    g.cursor = i
    const c = g.cards[i]
    if (c.up || c.found) {
      render()
      return
    }
    if (g.open.length === 2) {
      // a wrong pair is still showing: turn it back now so play keeps moving
      window.clearTimeout(hideRef.current)
      for (const j of g.open) g.cards[j].up = false
      g.open = []
    }
    c.up = true
    g.open.push(i)
    sfx.flip()
    if (g.open.length === 2) {
      const [a, b] = g.open
      const A = g.cards[a]
      const B = g.cards[b]
      g.moves++
      if (A.face.id === B.face.id) {
        A.found = B.found = true
        g.open = []
        g.streak++
        const pts = 100 * Math.min(5, g.streak)
        g.score += pts
        g.levelPts += pts
        sfx.match()
        setBanner({ text: g.streak > 1 ? `+${pts} · ${g.streak} in a row` : `+${pts}`, k: performance.now() })
        setLive(`${A.face.name}: a match. Plus ${pts}.`)
        if (g.cards.every((x) => x.found)) window.setTimeout(completeLevel, 650)
      } else {
        g.streak = 0
        setLive(`${A.face.name} and ${B.face.name}. No match.`)
        hideRef.current = window.setTimeout(() => {
          for (const j of [a, b]) if (!g.cards[j].found) g.cards[j].up = false
          g.open = []
          render()
        }, 850)
      }
    }
    render()
  }

  const peek = () => {
    if (g.phase !== 'play' || g.peekUsed || g.peeking) return
    window.clearTimeout(hideRef.current)
    for (const j of g.open) if (!g.cards[j].found) g.cards[j].up = false
    g.open = []
    g.peekUsed = true
    g.peeking = true
    sfx.flip()
    setLive('Peeking at every card for a moment.')
    render()
    window.setTimeout(() => {
      g.peeking = false
      render()
    }, 1300)
  }

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const cols = LEVELS[g.level].cols
    const n = g.cards.length
    let c = g.cursor
    if (e.key === 'ArrowRight') c = Math.min(n - 1, c + 1)
    else if (e.key === 'ArrowLeft') c = Math.max(0, c - 1)
    else if (e.key === 'ArrowDown') c = c + cols < n ? c + cols : c
    else if (e.key === 'ArrowUp') c = c - cols >= 0 ? c - cols : c
    else if (e.key === 'Home') c = 0
    else if (e.key === 'End') c = n - 1
    else return
    e.preventDefault()
    g.cursor = c
    render()
    cardRefs.current[c]?.focus()
  }

  const lv = LEVELS[g.level]
  const found = g.cards.filter((c) => c.found).length / 2
  const own = g.phase === 'play' || g.phase === 'paused'
  const s = g.summary
  const last = g.level === LEVELS.length - 1

  return (
    <div className="game game--dom game--pairs" data-own-escape={own ? 'on' : 'off'}>
      <div className="pairs__bar">
        <span className="pairs__score" aria-label={`Score ${g.score}`}>{g.score.toLocaleString()}</span>
        <span className="pairs__chip">Round {g.level + 1}/3</span>
        <span className="pairs__chip">{found}/{lv.pairs} pairs</span>
        <span className="pairs__chip">{g.moves} {g.moves === 1 ? 'move' : 'moves'}</span>
        <span className="pairs__chip" aria-label={`Time ${g.secs} seconds`}>{clock(g.secs)}</span>
        {g.streak > 1 && <span className="pairs__chip pairs__chip--hot">{g.streak} in a row</span>}
        <button type="button" className="pairs__peek" onClick={peek} disabled={g.phase !== 'play' || g.peekUsed}>
          {g.peekUsed ? 'Peek used' : 'Peek once'}
        </button>
        <Tools onPause={g.phase === 'play' ? pause : undefined} />
      </div>

      <div
        className={`pairs__grid${g.phase === 'paused' ? ' is-hidden' : ''}`}
        role="grid"
        aria-label={`Round ${g.level + 1}: ${lv.pairs} pairs of postcards`}
        aria-rowcount={Math.ceil(g.cards.length / lv.cols)}
        style={{ '--cols': lv.cols } as CSSProperties}
        onKeyDown={onGridKey}
      >
        {Array.from({ length: Math.ceil(g.cards.length / lv.cols) }, (_, r) => (
          <div key={r} role="row" className="pairs__row">
            {g.cards.slice(r * lv.cols, r * lv.cols + lv.cols).map((c, k) => {
              const i = r * lv.cols + k
              const up = c.up || c.found || g.peeking
              const label = c.found ? `${c.face.name}, matched` : c.up ? `${c.face.name}, face up` : `Card ${i + 1}, face down`
              return (
                <div key={c.key} role="gridcell">
                  <button
                    ref={(el) => { cardRefs.current[i] = el }}
                    type="button"
                    className={`pc${up ? ' is-up' : ''}${c.found ? ' is-found' : ''}`}
                    style={{ '--i': i, '--tint': c.face.tint } as CSSProperties}
                    tabIndex={i === g.cursor ? 0 : -1}
                    aria-label={label}
                    aria-disabled={c.found || g.phase !== 'play'}
                    onClick={() => flip(i)}
                  >
                    <span className="pc__inner">
                      <span className="pc__back" aria-hidden="true">
                        <span className="pc__stamp">M</span>
                        <span className="pc__lines"><i /><i /><i /></span>
                      </span>
                      <span className="pc__front" aria-hidden="true">
                        {c.face.img ? <img src={c.face.img} alt="" draggable={false} /> : <span className="pc__emoji">{c.face.emoji}</span>}
                        <span className="pc__name">{c.face.name}</span>
                        {c.found && <span className="pc__postmark">✓</span>}
                      </span>
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <Banner banner={banner} />
      <Live text={live} />

      {g.phase === 'ready' && (
        <Intro
          title="Postcard Pairs"
          emoji="💌"
          best={best}
          unit="points"
          onStart={start}
          keys={[['Click', 'flip'], ['Arrows', 'move'], ['Enter', 'flip'], ['P', 'pause']]}
        >
          <p>Three rounds: 6, 8, then 10 pairs of postcards. Matches in a row are worth more, up to 500 a pair.</p>
          <p>Few moves earn stars, a quick round earns a time bonus, and you get one peek per round.</p>
        </Intro>
      )}
      {g.phase === 'paused' && <Paused onResume={resume} onEnd={finish} note="The cards are hidden while you’re paused. Press P or Esc to carry on." />}
      {g.phase === 'between' && s && (
        <GameCard title={last ? 'All three rounds done' : `Round ${g.level + 1} done`}>
          <p className="pairs__stars" aria-label={`${s.stars} of 3 stars`}>
            {[1, 2, 3].map((n) => <span key={n} className={n <= s.stars ? 'is-on' : ''} aria-hidden="true">★</span>)}
          </p>
          <dl className="pairs__sum">
            <div><dt>Pairs</dt><dd>+{s.pairsPts.toLocaleString()}</dd></div>
            <div><dt>Stars ({s.moves} {s.moves === 1 ? 'move' : 'moves'})</dt><dd>+{s.starBonus}</dd></div>
            <div><dt>Time ({clock(s.secs)})</dt><dd>+{s.timeBonus}</dd></div>
            <div className="pairs__sum-total"><dt>Score</dt><dd>{g.score.toLocaleString()}</dd></div>
          </dl>
          {last ? (
            <p className="game__lede" role="status">Tallying your XP…</p>
          ) : (
            <button type="button" className="game__btn" autoFocus onClick={nextLevel}>Next round: {LEVELS[g.level + 1].pairs} pairs</button>
          )}
        </GameCard>
      )}
    </div>
  )
}
