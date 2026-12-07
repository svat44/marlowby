import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react'
import { BoxRender } from '../page/BoxRender'
import { RouteMap, type MapStop } from '../page/RouteMap'
import { ArrowRight } from '../Icons'
import { PAST_BOXES, type CityPhoto } from '../../data/pastBoxes'
import { PLANS, PLANS_NOTE } from '../../data/plans'
import { parseCoords } from '../../data/geo'
import { SEQ, phase } from './introTimeline'
// the map's own styles live with the Cities page
import '../../routes/Cities.css'
import './AboutTour.css'

/*
 * What follows the black: a slow tour of what Marlowby is, in seven panels that glide upward on their own (the first
 * storyboard's second sheet). It runs on the opening's playhead, so scrolling hurries it and scrolling back rewinds it,
 * and each panel rests for a moment before the next slides in. Everything here is true to the brief or labelled as sample.
 */

const PANELS = 7
/** Seconds the first panel takes to come up out of the black. */
const COME_UP = 1.4
/** The last panel stays put for this share of the tour. */
const HOLD = 0.04
/** Each panel's slot: it rests for the first part, then the next one slides in. */
const REST = 0.4

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

/** Where the tour is, 0 (first panel) to 6 (last), from the opening's playhead. */
function placeAt(h: number) {
  const seg = phase(h, SEQ.aboutFrom + COME_UP / SEQ.total, 1 - HOLD) * (PANELS - 1)
  if (seg >= PANELS - 1) return PANELS - 1
  const i = Math.floor(seg)
  return i + smoother(phase(seg - i, REST, 1))
}

const LABEL_SIDE: Record<string, MapStop['label']> = { Boston: 's', 'New Orleans': 's', Chicago: 'n', Austin: 'w', Seattle: 's', 'Santa Fe': 'n' }

const photoOf = (city: string) => PAST_BOXES.find((b) => b.city === city)!.photo

function Photo({ photo, sizes }: { photo: CityPhoto; sizes: string }) {
  const src = (w: number) => `/media/cities/${photo.file}-${w}.webp`
  return (
    <figure className="tour__photo">
      <img src={src(960)} srcSet={`${src(480)} 480w, ${src(960)} 960w, ${src(1600)} 1600w`} sizes={sizes} alt={photo.alt} loading="lazy" decoding="async" />
      <figcaption>
        Photo: {photo.author},{' '}
        <a href={photo.license.url} target="_blank" rel="noreferrer">{photo.license.name}</a>
        {' · '}
        <a href={photo.source} target="_blank" rel="noreferrer">source</a>
      </figcaption>
    </figure>
  )
}

function Panel({ index, at, tone, label, children }: { index: number; at?: number; tone: 'ground' | 'cream' | 'kraft'; label: string; children: ReactNode }) {
  // in the gliding tour only the panel on screen can take focus, so tabbing never drags the track sideways
  const away = at === undefined || at === index ? {} : { inert: '' }
  return (
    <section className={`tour__panel tour__panel--${tone}`} aria-labelledby={label} {...away}>
      <div className="tour__inner">{children}</div>
    </section>
  )
}

/** The seven panels, for the gliding tour (`at` is the one on screen) and for the still version. */
function Panels({ at }: { at?: number }) {
  const stops = useMemo<MapStop[]>(() => PAST_BOXES.map((b) => ({ name: b.city, ...parseCoords(b.coords), label: LABEL_SIDE[b.city] ?? 's' })), [])
  const trip = useMotionValue(PAST_BOXES.length - 1)
  const chicago = PAST_BOXES.find((b) => b.city === 'Chicago')!
  return (
    <>
    {/* 1 · the idea */}
    <Panel index={0} at={at} tone="ground" label="tour-idea">
      <div className="tour__cols">
        <div>
          <h2 id="tour-idea">A whole city, in a box.</h2>
          <p>Marlowby is a subscription box. Once a month you get a box packed with goods from one U.S. city, all of it made by that city’s own small businesses.</p>
        </div>
        <div className="tour__skyline" aria-hidden="true">
          <span className="tour__tower tour__tower--a" />
          <span className="tour__tower tour__tower--b" />
          <span className="tour__tower tour__tower--c" />
          <span className="tour__tower tour__tower--d" />
        </div>
      </div>
    </Panel>

    {/* 2 · what is inside */}
    <Panel index={1} at={at} tone="cream" label="tour-inside">
      <div className="tour__rows">
        <div className="tour__row">
          <div className="tour__art"><BoxRender size="min(54vh, 46vw)" open /></div>
          <div>
            <h2 id="tour-inside">Packed around one place.</h2>
            <p>Food and handmade goods from the city’s small businesses, and one cultural experience: a recipe, a playlist or a walking map.</p>
          </div>
        </div>
        <div className="tour__row tour__row--flip">
          <div>
            <h3>A sample box: Chicago</h3>
            <p>Caramel and cheddar popcorn, a screen print of the L tracks, and a river walk map that tells you which bridges lift.</p>
          </div>
          <Photo photo={chicago.photo} sizes="(max-width: 860px) 80vw, 40vw" />
        </div>
      </div>
    </Panel>

    {/* 3 · the route */}
    <Panel index={2} at={at} tone="ground" label="tour-cities">
      <div className="tour__cols">
        <div>
          <h2 id="tour-cities">Then it’s on to the next.</h2>
          <p>The box moves on every month: Boston, New Orleans, Chicago, Austin, Seattle and Santa Fe are our featured cities.</p>
          <p className="tour__small">The route and the boxes are samples for now.</p>
        </div>
        <div className="tour__map">
          <RouteMap stops={stops} travel={trip} current={stops.length - 1} />
        </div>
      </div>
    </Panel>

    {/* 4 · delivery */}
    <Panel index={3} at={at} tone="kraft" label="tour-delivery">
      <div className="tour__cols tour__cols--plane">
        <div>
          <h2 id="tour-delivery">Fast, free delivery.</h2>
          <p>From the city to your door, by air and by road. Shipping inside the U.S. is free on every plan.</p>
          <p className="tour__small">Plans are samples for illustration.</p>
        </div>
        <img className="tour__plane" src="/media/about-plane.webp" alt="A Marlowby plane flying over clouds, with a box hanging from a parachute beneath it" loading="lazy" decoding="async" />
      </div>
    </Panel>

    {/* 5 · what goes in */}
    <Panel index={4} at={at} tone="cream" label="tour-goods">
      <h2 id="tour-goods" className="tour__wide">Things to taste, hang up and listen to.</h2>
      <ul className="tour__frames">
        {[
          { city: 'Boston', kind: 'A local product', item: PAST_BOXES[0].items[0] },
          { city: 'Austin', kind: 'A small business’s craft', item: PAST_BOXES[3].items[2] },
          { city: 'New Orleans', kind: 'A cultural experience', item: PAST_BOXES[1].items[3] },
        ].map((f) => (
          <li key={f.city}>
            <Photo photo={photoOf(f.city)} sizes="(max-width: 860px) 80vw, 28vw" />
            <p className="tour__kind">{f.kind}</p>
            <p>{f.item}</p>
            <p className="tour__small">Sample box, {f.city}</p>
          </li>
        ))}
      </ul>
    </Panel>

    {/* 6 · how it is packed */}
    <Panel index={5} at={at} tone="kraft" label="tour-packed">
      <div className="tour__packed">
        <h2 id="tour-packed">How a box gets packed.</h2>
        <p className="tour__promise tour__promise--a">We buy from every partner at fair wholesale prices.</p>
        <p className="tour__promise tour__promise--b">Each maker’s story is in the box, so you know who you’re supporting.</p>
        <div className="tour__centre"><BoxRender size="100%" follow /></div>
        <p className="tour__promise tour__promise--c">The city changes every month, so the support moves around the country.</p>
        <p className="tour__promise tour__promise--d">If a maker runs short, we swap in another from the same city. We don’t pad the box.</p>
      </div>
    </Panel>

    {/* 7 · plans */}
    <Panel index={6} at={at} tone="ground" label="tour-plans">
      <div className="tour__plans">
        <div>
          <h2 id="tour-plans">Choose how much of the city you get.</h2>
          <div className="tour__actions">
            <Link to="/subscribe" className="btn btn--primary">Start my box <ArrowRight /></Link>
            <Link to="/plans" className="btn btn--ghost">Compare plans</Link>
          </div>
          <p className="tour__small">{PLANS_NOTE}</p>
        </div>
        <ul className="tour__prices">
          {PLANS.map((p) => (
            <li key={p.id}>
              <h3>{p.name}</h3>
              <p className="tour__price">${p.price} a month{p.bestValue ? <span className="tour__best"> · Best value</span> : null}</p>
              <p>{p.blurb}</p>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
    </>
  )
}

/** With Reduced Motion the tour doesn't glide: the same panels simply sit one under the other, after the story. */
export function AboutStatic() {
  return (
    <div className="tour tour--static" role="region" aria-label="About Marlowby">
      <Panels />
    </div>
  )
}

export default function AboutTour({ playhead, wake, hold }: { playhead: MotionValue<number>; wake: MotionValue<number>; hold: MotionValue<boolean> }) {
  const place = useTransform(playhead, placeAt)
  const y = useTransform(place, (v) => `${(-v / PANELS) * 100}%`)
  const comeUp = SEQ.aboutFrom + COME_UP / SEQ.total
  const opacity = useTransform([playhead, wake], ([h, w]: number[]) => phase(h, SEQ.aboutFrom, comeUp) * (1 - w))
  const visibility = useTransform(opacity, (o) => (o < 0.01 ? 'hidden' : 'visible'))
  const pointerEvents = useTransform(opacity, (o) => (o > 0.6 ? 'auto' : 'none'))
  const cue = useTransform([playhead, wake], ([h, w]: number[]) => phase(h, 0.985, 1) * (1 - w))
  const [at, setAt] = useState(0)
  useMotionValueEvent(place, 'change', (v) => setAt(Math.round(v)))
  // pausing holds the tour where it is; scrolling still moves it, and going back before it lets it run again
  const [paused, setPaused] = useState(false)
  useMotionValueEvent(playhead, 'change', (h) => {
    if (paused && h < SEQ.aboutFrom) {
      setPaused(false)
      hold.set(false)
    }
  })
  const toggle = () => {
    hold.set(!paused)
    setPaused(!paused)
  }

  return (
    <motion.div className="tour" style={{ opacity, visibility, pointerEvents }} role="region" aria-label="About Marlowby">
      <motion.div className="tour__track" style={{ y }}>
        <Panels at={at} />
      </motion.div>
      <button type="button" className="tour__pause" aria-pressed={paused} onClick={toggle}>
        {paused ? 'Play the tour' : 'Pause the tour'}
      </button>
      <motion.p className="tour__cue" style={{ opacity: cue }} aria-hidden="true">Keep scrolling</motion.p>
    </motion.div>
  )
}
