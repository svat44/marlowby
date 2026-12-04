import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { BoxRender } from '../components/page/BoxRender'
import { CityPhoto } from '../components/page/CityPhoto'
import { RouteMap, type MapStop } from '../components/page/RouteMap'
import { Chapter, EASE_OUT, Reveal } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import { PAST_BOXES } from '../data/pastBoxes'
import './Cities.css'

const LEGS = PAST_BOXES.length - 1
/** Which side of each dot its name sits on, so neighbours don't collide. */
const LABEL_SIDE: Record<string, MapStop['label']> = {
  Boston: 's',
  'New Orleans': 's',
  Chicago: 'n',
  Austin: 'w',
  Seattle: 's',
  'Santa Fe': 'n',
}

/** "42.3601° N · 71.0589° W" to numbers, west and south negative. */
function parseCoords(coords: string) {
  const [lat, lon] = coords.split('·').map((part) => {
    const n = parseFloat(part)
    return /[SW]/.test(part) ? -n : n
  })
  return { lat, lon }
}

/**
 * Scroll position to the box's place on the trip. The box rests at each city for the first and last third of its
 * stretch of scroll and travels in the middle, so every city gets a moment to be read.
 */
function toTrip(progress: number) {
  const raw = progress * LEGS
  const leg = Math.min(Math.floor(raw), LEGS - 1)
  const t = Math.min(Math.max((raw - leg - 0.33) / 0.34, 0), 1)
  return leg + t * t * (3 - 2 * t)
}

export default function Cities() {
  usePageTitle('Featured cities')
  const reduce = useReducedMotion()
  const tour = useRef<HTMLElement>(null)
  const picker = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [resting, setResting] = useState(true)
  const city = PAST_BOXES[index]

  const stops = useMemo<MapStop[]>(
    () => PAST_BOXES.map((b) => ({ name: b.city, ...parseCoords(b.coords), label: LABEL_SIDE[b.city] ?? 's' })),
    [],
  )

  const { scrollYProgress } = useScroll({ target: tour, offset: ['start start', 'end end'] })
  const trip = useTransform(scrollYProgress, (p) => (reduce ? Math.round(p * LEGS) : toTrip(p)))
  const follow = (v: number) => {
    setIndex(Math.round(v))
    setResting(Math.abs(v - Math.round(v)) < 0.02)
  }
  useMotionValueEvent(trip, 'change', follow)
  // a reload can land mid-tour, before any change event
  useEffect(() => follow(trip.get()), [trip])

  // on a phone the buttons scroll sideways: keep the current city's in view
  useEffect(() => {
    const row = picker.current
    const tab = row?.children[index] as HTMLElement | undefined
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return
    row.scrollTo({ left: tab.offsetLeft - row.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' })
  }, [index, reduce])

  /** The city buttons scroll to where that city rests. */
  const goTo = (i: number) => {
    const el = tour.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + (span * i) / LEGS, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div className="page cities">
      <PageHeader
        eyebrow="Featured cities"
        title="A different city every month"
        lede="One box, one city, packed with things made there. Scroll down and follow it around the country."
        note="These six are samples to show the idea. The real cities are announced soon."
      />

      <section
        className="cities__tour page__section"
        ref={tour}
        aria-labelledby="city-name"
        style={{ '--legs': LEGS } as React.CSSProperties}
      >
        <div className="cities__stage">
          <div className="cities__top">
            <Chapter>Six sample boxes, January to June</Chapter>
            <div className="cities__picker" ref={picker} role="group" aria-label="Jump to a city">
              {PAST_BOXES.map((box, i) => (
                <button
                  key={box.no}
                  type="button"
                  className="btn cities__tab"
                  aria-pressed={i === index}
                  onClick={() => goTo(i)}
                  style={{ '--tab-accent': box.accent } as React.CSSProperties}
                >
                  {box.city}
                </button>
              ))}
            </div>
          </div>

          <div className="cities__panel">
            <CityPhoto className="cities__photo" photo={city.photo} sizes="(max-width: 860px) 100vw, 60vw" />
            <div className="cities__plate" aria-live="polite">
              <p className="cities__month">
                <span className="cities__swatch" style={{ background: city.accent }} aria-hidden="true" />
                Box {city.no.replace('No. ', '')} · {city.month}
              </p>
              <AnimatePresence mode="wait" initial={false}>
                <motion.h2
                  key={city.city}
                  id="city-name"
                  className="cities__name"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                >
                  {city.city}
                </motion.h2>
              </AnimatePresence>
            </div>
            <div className="cities__box">
              {city.art ? (
                <img className="cities__art" src={city.art} alt="" />
              ) : (
                <BoxRender size="clamp(130px, 13vw, 210px)" open={reduce || resting} />
              )}
            </div>
          </div>

          <div className="cities__side">
            <RouteMap stops={stops} travel={trip} current={index} />
            <div className="cities__contents">
              <h3 className="cities__contents-title">In the {city.city} box</h3>
              <p className="cities__line" key={`line-${city.city}`}>
                {city.line}
              </p>
              <ul className="cities__items" key={`items-${city.city}`}>
                {city.items.map((item, i) => (
                  <motion.li
                    key={item}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 + i * 0.06, ease: EASE_OUT }}
                  >
                    {item}
                  </motion.li>
                ))}
              </ul>
              <p className="page__note">Sample contents.</p>
            </div>
          </div>
        </div>
      </section>

      <Reveal className="cta-band">
        <p className="cta-band__title">Get next month’s city at your door</p>
        <div className="cta-band__actions">
          <Link to="/plans" className="btn btn--primary">
            See plans <ArrowRight />
          </Link>
          <Link to="/boxes" className="btn btn--ink">
            Previous city boxes
          </Link>
        </div>
      </Reveal>
    </div>
  )
}
