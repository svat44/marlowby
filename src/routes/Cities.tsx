import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { MiniBox } from '../components/page/MiniBox'
import { EASE_OUT, Reveal, Words } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import { PAST_BOXES } from '../data/pastBoxes'
import './Cities.css'

/** One-word labels for the goods that rise out of each city's box (sample, like the contents). */
const GOODS: Record<string, string[]> = {
  Boston: ['Coffee', 'Taffy', 'Spice', 'Map'],
  'New Orleans': ['Chicory', 'Pralines', 'Hot sauce', 'Music'],
  Chicago: ['Popcorn', 'Spice rub', 'Print', 'Map'],
  Austin: ['BBQ rub', 'Salsa', 'Poster', 'Guide'],
  Seattle: ['Coffee', 'Salmon', 'Mug', 'Map'],
  'Santa Fe': ['Chile', 'Blue corn', 'Tile', 'Guide'],
}

export default function Cities() {
  usePageTitle('Featured cities')
  const reduce = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const swap = useRef(0)
  const city = PAST_BOXES[index]

  // the first box opens once the page has settled
  useEffect(() => {
    const t = window.setTimeout(() => setOpen(true), reduce ? 0 : 650)
    return () => window.clearTimeout(t)
  }, [reduce])
  useEffect(() => () => window.clearTimeout(swap.current), [])

  /** Close the lid, swap the city, open it again: the same box, travelling. */
  const pick = (i: number) => {
    if (i === index) return
    window.clearTimeout(swap.current)
    if (reduce) {
      setIndex(i)
      return
    }
    setOpen(false)
    swap.current = window.setTimeout(() => {
      setIndex(i)
      setOpen(true)
    }, 420)
  }

  return (
    <div className="page cities">
      <PageHeader
        eyebrow="Featured cities"
        title="A different city every month"
        lede="Each box is one U.S. city, filled by the small businesses that make it what it is."
        note="Sample cities for illustration. The featured cities will be announced soon."
      />

      <section className="cities__detail page__section" aria-labelledby="city-name">
        <div className="cities__picker" role="group" aria-label="Choose a city">
          {PAST_BOXES.map((box, i) => (
            <button
              key={box.no}
              type="button"
              className="btn cities__tab"
              aria-pressed={i === index}
              onClick={() => pick(i)}
              style={{ '--tab-accent': box.accent } as React.CSSProperties}
            >
              {box.city}
            </button>
          ))}
        </div>

        <div className="cities__detail-grid">
          <motion.div className="cities__stage" animate={{ backgroundColor: city.accent }} transition={{ duration: 0.5, ease: EASE_OUT }}>
            {city.art ? (
              <img className="cities__art" src={city.art} alt="" />
            ) : (
              <MiniBox
                size="clamp(170px, 24vw, 330px)"
                open={open}
                no={city.no}
                city={city.city}
                coords={city.month}
                greeting={`${city.city}.`}
                goods={GOODS[city.city] ?? []}
                accent={city.accent}
                spin={open ? -22 : -34}
              />
            )}
            <p className="cities__square-coords">{city.coords}</p>
          </motion.div>

          <div className="card cities__card" aria-live="polite">
            <p className="cities__month">
              Box {city.no} · {city.month}
            </p>
            <h2 className="cities__card-title" id="city-name" key={city.city}>
              <Words text={`What’s in the ${city.city} box`} now />
            </h2>
            <ul className="cities__items" key={`items-${city.city}`}>
              {city.items.map((item, i) => (
                <motion.li
                  key={item}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.55, delay: 0.25 + i * 0.07, ease: EASE_OUT }}
                >
                  <span className="cities__bullet" style={{ background: city.accent }} aria-hidden="true" />
                  {item}
                </motion.li>
              ))}
            </ul>
            <p className="page__note">Sample contents for illustration.</p>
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
