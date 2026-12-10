import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, type MotionStyle } from 'motion/react'
import { PackingList } from '../components/page/PackingList'
import { RouteLeg } from '../components/page/RouteLeg'
import { ArrowRight } from '../components/Icons'
import { PAST_BOXES, type PastBox } from '../data/pastBoxes'
import './PastBoxes.css'

/** The city's picture: its render when there is one, otherwise the city photograph. */
function Art({ box, open }: { box: PastBox; open: boolean }) {
  if (box.art) return <img className="past__render" src={box.art} alt="" loading="lazy" />
  void open
  const slug = box.city.toLowerCase().replace(/[^a-z]+/g, '-')
  return <img className="past__photo" src={`/media/cities/${slug}-960.webp`} alt="" loading="lazy" />
}

function Card({ box, i }: { box: PastBox; i: number }) {
  const [open, setOpen] = useState(false)
  return (
    <motion.article
      className="past__card"
      style={{ '--city-accent': box.accent } as MotionStyle}
      // pointer only: the cards don't link anywhere yet, so they take no keyboard focus and don't lift
      onHoverStart={() => setOpen(true)}
      onHoverEnd={() => setOpen(false)}
      aria-labelledby={`past-${i}`}
    >
      <RouteLeg className="past__leg" city={box.city} />
      <div className="past__text">
        <p className="past__month small-label">
          <span>{box.no}</span> {box.month}
        </p>
        <p className="past__coords small-label">{box.coords}</p>
        <h2 id={`past-${i}`} className="past__city">{box.city}</h2>
        <PackingList className="past__items" items={box.items} />
      </div>
      {/* decorative: the city and month are already in the text beside it */}
      <div className="past__art" aria-hidden="true">
        <Art box={box} open={open} />
      </div>
    </motion.article>
  )
}

export default function PastBoxes() {
  useEffect(() => {
    document.title = 'Sample city boxes · Marlowby'
    window.scrollTo(0, 0)
    return () => {
      document.title = 'Marlowby: Explore Your City, One Box at a Time'
    }
  }, [])

  return (
    <section className="past" aria-labelledby="past-title">
      <header className="past__head">
        <h1 id="past-title" className="past__title">
          Sample city boxes
        </h1>
        <p className="past__lede">Box concepts for six sample cities, to show what a month could hold. None of these have shipped.</p>
        <p className="past__note">These six are samples. The contents describe the kind of thing each box would hold.</p>
      </header>

      <div className="past__grid">
        {PAST_BOXES.map((box, i) => (
          <Card key={box.no} box={box} i={i} />
        ))}
      </div>

      <div className="past__actions">
        <Link to="/subscribe" className="btn btn--primary">
          Get next month’s city <ArrowRight />
        </Link>
        {/* a full load so the browser jumps to the section, as the nav links do */}
        <Link to="/how-it-works" className="btn btn--ghost">
          How it works
        </Link>
      </div>
    </section>
  )
}
