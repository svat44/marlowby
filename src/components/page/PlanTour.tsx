import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { easeInOut, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { PackingList } from './PackingList'
import { PAST_BOXES } from '../../data/pastBoxes'
import { productsForCity, type CityProduct } from '../../data/cityProducts'
import type { Plan } from '../../data/plans'
import './PlanTour.css'

type Addon = 'culture' | 'makers' | 'piece' | 'early'

/**
 * What each sample plan packs, and which sample city's goods fill its box on screen.
 * It mirrors the comparison columns, so the tour and the comparison can never disagree.
 * `pick` is which of the city's four goods sit in the box; `addons` are the extras each step up adds.
 */
export const TOUR: Record<Plan['id'], { city: string; pick: number[]; count: string; lines: string[]; addons: Addon[] }> = {
  taster: {
    city: 'chicago',
    pick: [0, 1, 2],
    count: '3 to 4',
    lines: ['3 to 4 small local goods', 'A city guide card', 'Free U.S. shipping (planned)'],
    addons: [],
  },
  explorer: {
    city: 'new-orleans',
    pick: [0, 1, 2, 3],
    count: '5 to 6',
    lines: ['5 to 6 local goods', 'A city guide card', 'A cultural experience', 'Stories from the makers', 'Free U.S. shipping (planned)'],
    addons: ['culture', 'makers'],
  },
  resident: {
    city: 'seattle',
    pick: [0, 1, 3],
    count: '7 to 8',
    lines: ['7 to 8 local goods', 'One larger handmade piece', 'A city guide card', 'A cultural experience', 'Stories from the makers', 'An early look at next month’s city', 'Free U.S. shipping (planned)'],
    addons: ['culture', 'makers', 'early', 'piece'],
  },
}

const cityFor = (id: Plan['id']) => PAST_BOXES.find((c) => c.photo.file === TOUR[id].city) ?? PAST_BOXES[0]
/** Built once, so the box art never re-packs just because the page re-rendered. */
export const TOUR_ITEMS = Object.fromEntries(
  (Object.keys(TOUR) as Plan['id'][]).map((id) => {
    const goods = productsForCity(cityFor(id).photo.file)
    return [id, TOUR[id].pick.map((n) => goods[n])]
  }),
) as Record<Plan['id'], CityProduct[]>

const ADDON_TEXT: Record<Addon, [string, string]> = {
  culture: ['Cultural experience', 'Something to do, not just keep'],
  makers: ['Maker stories', 'Who made it, and why'],
  piece: ['Larger handmade piece', 'Made by hand, in the box'],
  early: ['Early look', 'at next month’s city'],
}

/** The plan card: name, price, what it packs, and the way to checkout. Shared by the scroll tour and the stacked fallback. */
export function TierCard({ plan, step, total }: { plan: Plan; step: number; total: number }) {
  const best = Boolean(plan.bestValue)
  const tour = TOUR[plan.id]
  return (
    <article className={`tier__card${best ? ' tier__card--best' : ''}`}>
      <p className="tier__step">
        Plan {step} of {total}
        {best && <span className="tier__flag">Best value</span>}
      </p>
      <h2 id={`tier-title-${plan.id}`}>{plan.name}</h2>
      <p className="tier__price">
        <span className="tier__amount">${plan.price}</span> <span>a month</span>
      </p>
      <p className="tier__blurb">{plan.blurb}</p>
      <p className="tier__count">
        <span>{tour.count}</span> local goods a month
      </p>
      <PackingList className="packing--on-paper tier__list" items={tour.lines} />
      <Link to={`/subscribe?plan=${plan.id}`} className="tier__choose">
        Choose {plan.name} <span aria-hidden="true">↗</span>
      </Link>
      {plan.why && <p className="tier__why">{plan.why.replace('Why it’s the best value: for', 'For')}</p>}
    </article>
  )
}

const EASE = { ease: easeInOut }

/** Page scroll position at which plan `i` of `count` is fully in view. Mirrors the s mapping in PlanTour. */
export function tourScrollTop(el: HTMLElement, i: number, count: number) {
  const range = el.offsetHeight - window.innerHeight
  const p = ((i + 0.9) * 0.9) / (count - 1 + 0.9)
  return el.getBoundingClientRect().top + window.scrollY + p * range + 2
}

/** An extra that arrives with the step up: it drifts in from below once the box has turned. */
function AddonCard({ kind, n }: { kind: Addon; n: number }) {
  const [label, line] = ADDON_TEXT[kind]
  return (
    <motion.div
      className={`addon addon--${kind}`}
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.5 + n * 0.14, ease: [0.25, 0.6, 0.3, 1] }}
    >
      <b>{label}</b>
      {line && <span>{line}</span>}
    </motion.div>
  )
}

const FRAMES = 60
/** Where the box rests when a plan is fully in: a little off straight-on, so you see two sides and the top. */
const REST = 28
/** Full turns the box makes for each step from one plan to the next, so it spins fast while you scroll. */
const TURNS = 2
/** Size of each rendered frame (public/media/turn): the box is a still sequence, one picture every 6 degrees. */
const FRAME_W = 900
const FRAME_H = 700

const frames: Partial<Record<Plan['id'], HTMLImageElement[]>> = {}
/** The 60 pictures of one plan's box turning, loaded once and kept. */
function sequence(id: Plan['id']) {
  frames[id] ??= Array.from({ length: FRAMES }, (_, i) => {
    const img = new Image()
    img.decoding = 'async'
    img.src = `/media/turn/${id}-${String(i).padStart(2, '0')}.webp`
    return img
  })
  return frames[id]!
}

/**
 * The one box, shown as a turntable. Each plan has 60 pictures of its box (the same carton, packed with that plan's
 * goods) taken from every angle, and the page scroll picks the picture: scroll down and it spins, scroll up and it
 * spins back. Nothing is stretched or squashed, because every angle is its own picture. Two plans overlap briefly in
 * the middle of each step, so the goods swap as a dissolve while the box carries on turning.
 */
function TurnBox({ plans, s }: { plans: Plan[]; s: MotionValue<number> }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  const draw = useCallback(() => {
    const el = canvas.current
    if (!el) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const box = el.getBoundingClientRect()
    const w = Math.round(box.width * dpr)
    const h = Math.round(box.height * dpr)
    if (el.width !== w || el.height !== h) {
      el.width = w
      el.height = h
    }
    const g = el.getContext('2d')
    if (!g) return
    g.clearRect(0, 0, w, h)
    const v = s.get()
    const angle = (((v * 360 * TURNS + REST) % 360) + 360) % 360
    const frame = Math.round((angle / 360) * FRAMES) % FRAMES
    // the pictures have clear space round the box, so they are drawn larger than their frame
    const scale = Math.min(w / FRAME_W, h / FRAME_H) * 1.4
    const dw = FRAME_W * scale
    const dh = FRAME_H * scale
    const dx = (w - dw) / 2
    const dy = (h - dh) / 2
    const layers = plans
      .map((p, i) => ({ id: p.id, weight: Math.min(Math.max((0.6 - Math.abs(v - i)) / 0.2, 0), 1) }))
      .filter((l) => l.weight > 0)
      .sort((a, b) => b.weight - a.weight)
    for (const layer of layers) {
      const seq = sequence(layer.id)
      const img = seq[frame]
      if (!img.complete || !img.naturalWidth) continue
      g.globalAlpha = layer.weight
      g.drawImage(img, dx, dy, dw, dh)
    }
    g.globalAlpha = 1
  }, [plans, s])

  useMotionValueEvent(s, 'change', draw)
  useEffect(() => {
    // first plan's pictures first, then the others, so the box shows up at once
    const order = [...plans].sort((a, b) => (a.id === plans[0].id ? -1 : b.id === plans[0].id ? 1 : 0))
    for (const p of order) for (const img of sequence(p.id)) img.addEventListener('load', draw)
    const resize = new ResizeObserver(draw)
    if (canvas.current) resize.observe(canvas.current)
    draw()
    return () => resize.disconnect()
  }, [plans, draw])

  return <canvas ref={canvas} className="tour__canvas" aria-hidden="true" />
}

/** The box with this step's extras around it. The extras arrive once the plan has settled. */
function TourBox({ plans, s, active }: { plans: Plan[]; s: MotionValue<number>; active: number }) {
  const id = plans[active].id
  const city = cityFor(id)
  return (
    <div className="tour__box" aria-hidden="true">
      <TurnBox plans={plans} s={s} />
      <p className="tour__postcard" key={`${id}-card`}>
        Greetings from<br />
        <em>{city.city}.</em>
        <b>✳</b>
      </p>
      {TOUR[id].addons.map((kind, n) => (
        <AddonCard key={`${id}-${kind}`} kind={kind} n={n} />
      ))}
    </div>
  )
}

/** The card slides up from the bottom of the frame, rests, then lifts away as the next one rises. */
function TourPanel({ plan, i, total, s, active }: { plan: Plan; i: number; total: number; s: MotionValue<number>; active: boolean }) {
  const y = useTransform(s, [i - 1, i - 0.1, i + 0.4, i + 0.85], ['85vh', '0vh', '0vh', '-18vh'], EASE)
  const opacity = useTransform(s, [i - 1, i - 0.45, i - 0.1, i + 0.35, i + 0.8], [0, 0, 1, 1, 0], EASE)
  // a card that isn't the one on screen can't be tabbed to or read out
  const hidden = { inert: active ? undefined : '', 'aria-hidden': active ? undefined : true } as Record<string, unknown>
  return (
    <motion.div className="tour__panel" style={{ y, opacity }} {...hidden}>
      <TierCard plan={plan} step={i + 1} total={total} />
    </motion.div>
  )
}

/**
 * The scroll tour. One pinned frame with one box that spins as you scroll and is re-packed for each plan, while the
 * plan's details rise from the bottom of the right-hand side.
 */
export function PlanTour({ plans, behavior, onCompare }: { plans: Plan[]; behavior: ScrollBehavior; onCompare: () => void }) {
  const reduce = useReducedMotion()
  const wrap = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })
  // s counts plans: 0 is the first plan fully in, 2 the last. It starts a little before 0 so the first box also arrives.
  const s = useTransform(scrollYProgress, [0, 0.9, 1], [-0.9, plans.length - 1, plans.length - 1])
  const [step, setStep] = useState(() => Math.round(s.get()))
  useMotionValueEvent(s, 'change', (v) => setStep(Math.round(v)))
  useEffect(() => setStep(Math.round(s.get())), [s])
  const active = Math.min(Math.max(step, 0), plans.length - 1)

  const jump = (i: number) => {
    const el = wrap.current
    if (!el) return
    window.scrollTo({ top: tourScrollTop(el, i, plans.length), behavior: reduce ? 'auto' : behavior })
  }

  return (
    <div className="tour" ref={wrap} id="tour">
      <div className="tour__stage">
        <div className="tour__art">
          <TourBox plans={plans} s={s} active={active} />
        </div>
        <div className="tour__panels">
          {plans.map((plan, i) => (
            <TourPanel key={plan.id} plan={plan} i={i} total={plans.length} s={s} active={active === i} />
          ))}
        </div>

        <div className="tour__nav">
          {active < plans.length - 1 ? (
            <button type="button" className="tour__hint" onClick={() => jump(active + 1)}>
              Scroll down for {plans[active + 1].name} <span aria-hidden="true">↓</span>
            </button>
          ) : (
            <button type="button" className="tour__hint" onClick={onCompare}>
              Compare all three plans <span aria-hidden="true">→</span>
            </button>
          )}
          <div className="tour__dots" role="group" aria-label="Jump to a plan">
            {plans.map((plan, i) => (
              <button key={plan.id} type="button" aria-current={active === i ? 'step' : undefined} onClick={() => jump(i)}>
                <span aria-hidden="true">0{i + 1}</span> {plan.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
