import { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { ArrowRight } from '../components/Icons'
import { PAST_BOXES } from '../data/pastBoxes'
import './Cities.css'

const EASE = [0.2, 0, 0, 1] as const

export default function Cities() {
  usePageTitle('Featured cities')

  const [index, setIndex] = useState(0)
  const city = PAST_BOXES[index]
  const detailRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const offset = reduceMotion ? 0 : 12

  const selectCity = (i: number) => {
    setIndex(i)
    detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section className="page">
      <PageHeader
        eyebrow="Featured cities"
        title="A different city every month"
        lede="Each box is one real U.S. city, filled by its own small businesses."
        note="Sample cities for illustration. The team will announce the featured cities soon."
      />

      <div className="cities__picker" role="group" aria-label="Choose a city">
        {PAST_BOXES.map((box, i) => {
          const selected = i === index
          return (
            <button
              key={box.no}
              type="button"
              className="btn btn--ghost cities__tab"
              aria-pressed={selected}
              onClick={() => setIndex(i)}
              style={
                selected
                  ? { boxShadow: `inset 0 -3px 0 ${box.accent}`, backgroundColor: 'var(--state-hover)' }
                  : undefined
              }
            >
              {box.city}
            </button>
          )
        })}
      </div>

      <section ref={detailRef} className="cities__detail page__section" aria-label={`${city.city} box`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={city.no}
            className="cities__detail-grid"
            initial={{ opacity: 0, y: offset }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -offset }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <div className="cities__square" style={{ background: city.accent }}>
              {city.art ? (
                <img className="cities__art" src={city.art} alt="" />
              ) : (
                <>
                  <p className="cities__square-city">{city.city}</p>
                  <p className="cities__square-coords">{city.coords}</p>
                </>
              )}
            </div>

            <div className="card cities__card">
              <p className="cities__month">
                Box {city.no} · {city.month}
              </p>
              <h2 className="cities__card-title">What's in the {city.city} box</h2>
              <ul className="cities__items">
                {city.items.map((item) => (
                  <li key={item}>
                    <span className="cities__bullet" style={{ background: city.accent }} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="page__note">Sample contents for illustration.</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      <section className="page__section" aria-labelledby="cities-all">
        <h2 className="page__h2" id="cities-all">All cities</h2>
        <div className="page__grid-3">
          {PAST_BOXES.map((box, i) => (
            <button
              key={box.no}
              type="button"
              className="card cities__tile"
              aria-pressed={i === index}
              aria-label={`${box.city}, ${box.month}`}
              onClick={() => selectCity(i)}
            >
              <span className="cities__tile-bar" style={{ background: box.accent }} aria-hidden="true" />
              <span className="cities__tile-body">
                <h3>{box.city}</h3>
                <span className="cities__tile-month">{box.month}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="page__actions">
        <Link to="/plans" className="btn btn--primary">
          See plans <ArrowRight />
        </Link>
        <Link to="/boxes" className="btn btn--ghost">
          Previous city boxes
        </Link>
      </div>
    </section>
  )
}
