import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import atlas from 'us-atlas/states-albers-10m.json'
import type { GameProps } from './index'
import { getStore } from '../store'
import { shuffled } from '../ui'
import { PROJ, useUsShapes } from '../pages/UsMap'
import { reducedMotion, sfx } from './engine'
import { Intro, Live } from './GameUI'
import './games.css'

/*
 * Pin Drop: five rounds. Read a clue, drop a pin where you think the city is, and score by distance.
 * Extra clues lower the most a round can earn. Works with a mouse, touch, or arrow keys and Enter.
 */
type Spot = { name: string; state: string; lat: number; lon: number; clues: [string, string, string] }
const SPOTS: Spot[] = [
  { name: 'Boston', state: 'Massachusetts', lat: 42.3601, lon: -71.0589, clues: ['A harbor city in New England, and one of the oldest in the country.', 'Its Common, set aside in 1634, is often called the oldest public park in the U.S.', 'Colonists dumped crates of tea into its harbor in 1773.'] },
  { name: 'New Orleans', state: 'Louisiana', lat: 29.9511, lon: -90.0715, clues: ['Sits on a bend of a great river, not far from the Gulf.', 'Beignets and chicory coffee are a café classic here.', 'Mardi Gras parades roll through its streets every year.'] },
  { name: 'Chicago', state: 'Illinois', lat: 41.8781, lon: -87.6298, clues: ['A big city on the shore of one of the Great Lakes.', 'Its river is dyed green for St. Patrick’s Day.', 'Home of deep-dish pizza and a mirrored sculpture nicknamed the Bean.'] },
  { name: 'Austin', state: 'Texas', lat: 30.2672, lon: -97.7431, clues: ['A state capital in the South, with a river running through downtown.', 'On summer evenings, bats pour out from under a downtown bridge.', 'It calls itself the Live Music Capital of the World.'] },
  { name: 'Seattle', state: 'Washington', lat: 47.6062, lon: -122.3321, clues: ['A Pacific Northwest port with mountain ranges to the east and west.', 'Fishmongers toss fish at a market that opened in 1907.', 'The Space Needle was built for its 1962 World’s Fair.'] },
  { name: 'Santa Fe', state: 'New Mexico', lat: 35.687, lon: -105.9378, clues: ['A high-desert state capital, about 7,000 feet up.', 'Adobe buildings ring a plaza laid out in the early 1600s.', 'It’s the oldest state capital city in the U.S.'] },
  { name: 'New York', state: 'New York', lat: 40.7128, lon: -74.006, clues: ['The most populous city in the country, on a big natural harbor.', 'Its subway runs 24 hours a day.', 'A copper statue holding a torch stands in its harbor.'] },
  { name: 'San Francisco', state: 'California', lat: 37.7749, lon: -122.4194, clues: ['A hilly city at the tip of a peninsula, known for summer fog.', 'Cable cars still climb its steep streets.', 'The Golden Gate Bridge links it to Marin County.'] },
  { name: 'Nashville', state: 'Tennessee', lat: 36.1627, lon: -86.7816, clues: ['A state capital on the Cumberland River.', 'The Grand Ole Opry has broadcast from here since 1925.', 'Its nickname is Music City.'] },
  { name: 'Denver', state: 'Colorado', lat: 39.7392, lon: -104.9903, clues: ['A big city where the Great Plains meet the Rocky Mountains.', 'A step of its state capitol is marked as one mile above sea level.', 'Its nickname is the Mile High City.'] },
  { name: 'Miami', state: 'Florida', lat: 25.7617, lon: -80.1918, clues: ['A big subtropical city near the southern tip of a long peninsula.', 'Its Little Havana neighborhood is known for Cuban coffee and Calle Ocho.', 'The Everglades spread out to its west.'] },
  { name: 'Phoenix', state: 'Arizona', lat: 33.4484, lon: -112.074, clues: ['A desert state capital, one of the hottest big cities in the country.', 'Saguaro cacti grow on the mountains around it.', 'It’s named for a mythical bird that rises from its ashes.'] },
  { name: 'Memphis', state: 'Tennessee', lat: 35.1495, lon: -90.049, clues: ['A Southern river city on a bluff above the Mississippi.', 'Beale Street is famous for live blues.', 'Elvis Presley’s home, Graceland, is here.'] },
  { name: 'Salt Lake City', state: 'Utah', lat: 40.7608, lon: -111.891, clues: ['A state capital in a mountain valley out West.', 'A huge, very salty lake lies to its northwest.', 'It hosted the 2002 Winter Olympics.'] },
  { name: 'Detroit', state: 'Michigan', lat: 42.3314, lon: -83.0458, clues: ['A Great Lakes city on a river, right across from Canada.', 'Motown Records was founded here in 1959.', 'Its nickname is the Motor City.'] },
  { name: 'Philadelphia', state: 'Pennsylvania', lat: 39.9526, lon: -75.1652, clues: ['An East Coast city between the Delaware and Schuylkill rivers.', 'The Liberty Bell is on display here.', 'The Declaration of Independence was signed here in 1776.'] },
  { name: 'Atlanta', state: 'Georgia', lat: 33.749, lon: -84.388, clues: ['A Southern state capital with one of the busiest airports in the world.', 'It hosted the 1996 Summer Olympics.', 'Martin Luther King Jr. was born here.'] },
  { name: 'St. Louis', state: 'Missouri', lat: 38.627, lon: -90.1994, clues: ['A river city just below where the Missouri meets the Mississippi.', 'Toasted ravioli is a local favorite.', 'The 630-foot Gateway Arch stands on its riverfront.'] },
]
const ROUNDS = 5
const MAX = [1000, 800, 600]
const VW = 975
const VH = 610

type Phase = 'ready' | 'guess' | 'reveal'
type Pt = { x: number; y: number }
type Result = { d: number; pts: number; guess: Pt; target: Pt }
type Box = { x: number; y: number; w: number; h: number }
const FULL: Box = { x: 0, y: 0, w: VW, h: VH }

/** The view that frames your pin and the answer, so a 100-mile miss still reads clearly. */
function frame(a: Pt, b: Pt): Box {
  let w = Math.max(Math.abs(a.x - b.x) + 280, 320)
  let h = Math.max(Math.abs(a.y - b.y) + 180, (300 * VH) / VW)
  if (w / h > VW / VH) h = (w * VH) / VW
  else w = (h * VW) / VH
  if (w >= VW) return FULL
  const cx = (a.x + b.x) / 2
  const cy = (a.y + b.y) / 2 + 10
  return { x: Math.min(VW - w, Math.max(0, cx - w / 2)), y: Math.min(VH - h, Math.max(0, cy - h / 2)), w, h }
}

function miles(a: [number, number], b: [number, number]) {
  const R = 3958.8
  const r = Math.PI / 180
  const dLat = (b[1] - a[1]) * r
  const dLon = (b[0] - a[0]) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
const scoreFor = (d: number, clues: number) => {
  const max = MAX[clues - 1]
  return d <= 25 ? max : Math.round(max * Math.max(0, 1 - (d - 25) / 1000))
}
const verdict = (d: number) => (d < 50 ? 'Bullseye!' : d < 150 ? 'So close.' : d < 400 ? 'Right part of the country.' : d < 800 ? 'In the neighborhood, roughly.' : 'A long way off.')
const xpFor = (s: number) => (s > 0 ? Math.min(120, 10 + Math.floor(s / 40)) : 0)

/** The state under a point of the map, for "Your pin is over Kansas". */
function useStateLookup() {
  return useMemo(() => {
    const topo = atlas as unknown as Topology
    const path = geoPath()
    const fc = feature(topo, topo.objects.states as never) as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, { name: string }>
    const shapes = fc.features.map((f) => ({ name: f.properties.name, p: new Path2D(path(f) ?? '') }))
    const ctx = document.createElement('canvas').getContext('2d')
    return (pt: Pt) => (ctx ? shapes.find((s) => ctx.isPointInPath(s.p, pt.x, pt.y))?.name ?? null : null)
  }, [])
}

const PinShape = ({ at, scale, className }: { at: Pt; scale: number; className: string }) => (
  <g transform={`translate(${at.x} ${at.y}) scale(${scale})`}>
    <g className={className}>
      <path d="M0 0C-7-11-12-16-12-23a12 12 0 1 1 24 0c0 7-5 12-12 23z" />
      <circle cx="0" cy="-23" r="4.5" className="pd__pinhole" />
    </g>
  </g>
)

export default function PinDrop({ onFinish }: GameProps) {
  const best = getStore().best.pindrop ?? 0
  const { land, borders } = useUsShapes()
  const stateAt = useStateLookup()
  const mapRef = useRef<SVGSVGElement>(null)
  const [order] = useState(() => shuffled(SPOTS).slice(0, ROUNDS))
  const [phase, setPhase] = useState<Phase>('ready')
  const [round, setRound] = useState(0)
  const [clues, setClues] = useState(1)
  const [pin, setPin] = useState<Pt | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [total, setTotal] = useState(0)
  const [history, setHistory] = useState<number[]>([])
  const [focused, setFocused] = useState(false)
  const [live, setLive] = useState('')
  const [warn, setWarn] = useState('')
  const finished = useRef(false)
  const [vb, setVb] = useState<Box>(FULL)
  const vbRef = useRef<Box>(FULL)
  vbRef.current = vb

  // ease the map in on the answer, and back out for the next round
  useEffect(() => {
    const to = result ? frame(result.guess, result.target) : FULL
    if (reducedMotion()) {
      setVb(to)
      return
    }
    const from = vbRef.current
    const t0 = performance.now()
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / (result ? 850 : 500))
      const e = 1 - (1 - p) ** 3
      setVb({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e })
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [result])

  const spot = order[round]
  const over = pin ? stateAt(pin) : null

  const start = () => {
    setPhase('guess')
    setLive(`Round 1 of ${ROUNDS}. ${order[0].clues[0]}`)
    requestAnimationFrame(() => mapRef.current?.focus())
  }

  const place = (pt: Pt) => {
    if (phase !== 'guess') return
    if (!PROJ.invert?.([pt.x, pt.y])) {
      setWarn('Drop the pin on the map of the U.S.')
      return
    }
    setWarn('')
    setPin(pt)
    sfx.flip()
  }

  const toSvg = (e: PointerEvent<SVGSVGElement>): Pt | null => {
    const svg = e.currentTarget
    const m = svg.getScreenCTM()
    if (!m) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }

  const lockIn = () => {
    if (phase !== 'guess' || !pin) return
    const ll = PROJ.invert?.([pin.x, pin.y])
    if (!ll) {
      setWarn('Drop the pin on the map of the U.S.')
      return
    }
    const d = Math.round(miles([ll[0], ll[1]], [spot.lon, spot.lat]))
    const pts = scoreFor(d, clues)
    const tp = PROJ([spot.lon, spot.lat]) ?? [0, 0]
    setResult({ d, pts, guess: pin, target: { x: tp[0], y: tp[1] } })
    setTotal((t) => t + pts)
    setHistory((h) => [...h, pts])
    setPhase('reveal')
    if (pts >= 900) sfx.win()
    else sfx.pin()
    setLive(`${spot.name}, ${spot.state}. You were ${d.toLocaleString()} miles away. ${pts} points.`)
  }

  const next = () => {
    if (round + 1 >= ROUNDS) {
      if (finished.current) return
      finished.current = true
      onFinish(total, xpFor(total))
      return
    }
    const r = round + 1
    setRound(r)
    setClues(1)
    setPin(null)
    setResult(null)
    setWarn('')
    setPhase('guess')
    setLive(`Round ${r + 1} of ${ROUNDS}. ${order[r].clues[0]}`)
    requestAnimationFrame(() => mapRef.current?.focus())
  }

  const moreClue = () => {
    if (phase !== 'guess' || clues >= 3) return
    const c = clues + 1
    setClues(c)
    sfx.flip()
    setLive(`Clue ${c}: ${spot.clues[c - 1]} This round is now worth up to ${MAX[c - 1]}.`)
  }

  const onMapKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (phase !== 'guess') return
    const step = e.shiftKey ? 36 : 9
    const at = pin ?? { x: VW / 2, y: VH / 2 }
    let nx = at.x
    let ny = at.y
    if (e.key === 'ArrowLeft') nx -= step
    else if (e.key === 'ArrowRight') nx += step
    else if (e.key === 'ArrowUp') ny -= step
    else if (e.key === 'ArrowDown') ny += step
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (pin) lockIn()
      else place(at)
      return
    } else return
    e.preventDefault()
    const pt = { x: Math.min(VW - 4, Math.max(4, nx)), y: Math.min(VH - 4, Math.max(4, ny)) }
    setPin(pt)
    setWarn('')
  }

  const r = result
  const k = VW / vb.w
  const inv = 1 / k
  let mid: Pt | null = null
  // near the edge of the view, labels grow inward so they never clip
  const end = r ? frame(r.guess, r.target) : FULL
  const rel = r ? (r.target.x - end.x) / end.w : 0.5
  const edge = rel < 0.16 ? 'start' : rel > 0.84 ? 'end' : 'middle'
  if (r) {
    // the distance label sits beside the line, not on it
    const dx = r.target.x - r.guess.x
    const dy = r.target.y - r.guess.y
    const len = Math.hypot(dx, dy) || 1
    const side = dx >= 0 ? 1 : -1
    mid = { x: (r.guess.x + r.target.x) / 2 + (-dy / len) * 22 * inv * side, y: (r.guess.y + r.target.y) / 2 + (dx / len) * 22 * inv * side }
  }

  return (
    <div className="game game--dom game--pindrop">
      <div className="pd__mapwrap">
        <svg
          ref={mapRef}
          className={`pd__map${phase === 'guess' ? ' is-live' : ''}`}
          viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
          role="application"
          aria-roledescription="map"
          aria-label="Map of the United States. Arrow keys move your pin, Shift moves it faster, Enter drops it or locks in your guess."
          aria-describedby="pd-over"
          tabIndex={phase === 'guess' ? 0 : -1}
          onPointerDown={(e) => {
            const p = toSvg(e)
            if (p) place(p)
          }}
          onKeyDown={onMapKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          <rect width={VW} height={VH} className="pd__sea" />
          <path d={land} className="pd__land" />
          <path d={borders} className="pd__borders" style={{ strokeWidth: 1.2 * inv }} />
          {pin && phase === 'guess' && focused && (
            <g className="pd__cross" transform={`translate(${pin.x} ${pin.y}) scale(${inv})`} aria-hidden="true">
              <circle r="18" />
              <path d="M-30 0h-10M30 0h10M0-30v-10M0 30v10" />
            </g>
          )}
          {r && mid && (
            <g aria-hidden="true">
              <path className="pd__line" d={`M${r.guess.x} ${r.guess.y}L${r.target.x} ${r.target.y}`} pathLength={1} style={{ strokeWidth: 3 * inv }} />
              <g className="pd__dist" transform={`translate(${mid.x} ${mid.y}) scale(${inv})`}>
                <text dy="0.35em">{r.d.toLocaleString()} mi</text>
              </g>
              <g transform={`translate(${r.target.x} ${r.target.y}) scale(${inv})`}>
                <g className="pd__target">
                  <circle r="11" />
                  <path d="M0-6l1.8 3.8 4.2.5-3.1 2.9.8 4.1L0 3.3-3.7 5.3l.8-4.1-3.1-2.9 4.2-.5z" />
                </g>
                <text className="pd__label" y={34} x={edge === 'start' ? -14 : edge === 'end' ? 14 : 0} textAnchor={edge}>{spot.name}</text>
              </g>
            </g>
          )}
          {pin && <PinShape at={r ? r.guess : pin} scale={inv} className={`pd__pin${r ? ' is-locked' : ''}`} />}
        </svg>
        <p className="pd__over" id="pd-over" aria-live="polite">
          {warn || (phase === 'guess' ? (pin ? `Your pin is over ${over ?? 'the water'}.` : 'Click or tap the map to drop a pin.') : ' ')}
        </p>
      </div>

      <aside className="pd__side" aria-label="Clues and score">
        <div className="pd__top">
          <p className="pd__round">Round {Math.min(round + 1, ROUNDS)} of {ROUNDS}</p>
          <p className="pd__total"><strong>{total.toLocaleString()}</strong> points</p>
        </div>
        <ol className="pd__dots" aria-label="Rounds">
          {Array.from({ length: ROUNDS }, (_, i) => (
            <li key={i} className={i < history.length ? 'is-done' : i === round ? 'is-now' : ''}>
              <span className="visually-hidden">Round {i + 1}: </span>
              {i < history.length ? history[i] : ' '}
            </li>
          ))}
        </ol>

        {phase !== 'reveal' && (
          <>
            <ol className="pd__clues">
              {spot.clues.slice(0, clues).map((c, i) => <li key={i}>{c}</li>)}
            </ol>
            <div className="pd__actions">
              <button type="button" className="game__btn" disabled={!pin || phase !== 'guess'} onClick={lockIn}>Lock in my guess</button>
              <button type="button" className="game__btn game__btn--quiet" disabled={clues >= 3 || phase !== 'guess'} onClick={moreClue}>
                {clues >= 3 ? 'No more clues' : `Another clue (worth up to ${MAX[clues]})`}
              </button>
            </div>
          </>
        )}

        {phase === 'reveal' && r && (
          <div className="pd__result">
            <p className="pd__verdict">{verdict(r.d)}</p>
            <h3 className="pd__city">{spot.name}<span>, {spot.state}</span></h3>
            <p className="pd__miles">{r.d.toLocaleString()} miles from your pin</p>
            <p className="pd__pts">+{r.pts.toLocaleString()}</p>
            <p className="pd__fact">{spot.clues[2]}</p>
            <button type="button" className="game__btn" autoFocus onClick={next}>{round + 1 >= ROUNDS ? 'See my score' : 'Next city'}</button>
          </div>
        )}
      </aside>

      <Live text={live} />
      {phase === 'ready' && (
        <Intro
          title="Pin Drop"
          emoji="📍"
          best={best}
          unit="points"
          onStart={start}
          keys={[['Click', 'drop a pin'], ['Arrows', 'move it'], ['Enter', 'lock in']]}
        >
          <p>Five mystery cities. Read the clue, drop a pin where you think it is, and lock in your guess.</p>
          <p>Within 25 miles earns the full 1,000. Each extra clue lowers what a round can earn.</p>
        </Intro>
      )}
    </div>
  )
}
