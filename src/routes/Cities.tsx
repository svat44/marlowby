import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { BoxRender } from '../components/page/BoxRender'
import { CityPhoto } from '../components/page/CityPhoto'
import { EASE_OUT, Reveal, Words } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import { PAST_BOXES } from '../data/pastBoxes'
import './Cities.css'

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

        <CityPhoto className="cities__photo" photo={city.photo} sizes="(max-width: 860px) 100vw, min(90vw, 1400px)" />

        <div className="cities__detail-grid">
          <motion.div className="cities__stage" animate={{ backgroundColor: city.accent }} transition={{ duration: 0.5, ease: EASE_OUT }}>
            {city.art ? (
              <img className="cities__art" src={city.art} alt="" />
            ) : (
              <BoxRender size="clamp(240px, 32vw, 460px)" open={open} />
            )}
            <p className="cities__square-coords">{city.coords}</p>
          </motion.div>

          <div className="sheet cities__card" aria-live="polite">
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
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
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
