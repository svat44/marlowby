import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, type MotionStyle } from 'motion/react'
import { BoxRender } from '../components/page/BoxRender'
import { ArrowRight } from '../components/Icons'
import { PAST_BOXES, type PastBox } from '../data/pastBoxes'
import './PastBoxes.css'

const EASE = [0.16, 1, 0.3, 1] as const

/** The city's symbol: its Blender render when there is one, otherwise the wooden box, which opens on hover. */
function Art({ box, open }: { box: PastBox; open: boolean }) {
  if (box.art) return <img className="past__render" src={box.art} alt="" loading="lazy" />
  return <BoxRender className="past__object" size="min(100%, 360px)" open={open} />
}

function Card({ box, i }: { box: PastBox; i: number }) {
  const [open, setOpen] = useState(false)
  return (
    <motion.article
      className="past__card"
      style={{ '--city-accent': box.accent } as MotionStyle}
      initial={{ opacity: 0, y: 48 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.9, delay: (i % 2) * 0.12, ease: EASE }}
      // pointer only: the cards don't link anywhere yet, so they take no keyboard focus and don't lift
      onHoverStart={() => setOpen(true)}
      onHoverEnd={() => setOpen(false)}
      aria-labelledby={`past-${i}`}
    >
      <div className="past__text">
        <p className="past__month small-label">
          <span>{box.no}</span> {box.month}
        </p>
        <p className="past__coords small-label">{box.coords}</p>
        <h2 id={`past-${i}`} className="past__city">{box.city}</h2>
        <motion.ul
          className="past__items"
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, amount: 0.6 }}
          variants={{ shown: { transition: { staggerChildren: 0.07, delayChildren: 0.25 + (i % 2) * 0.12 } } }}
        >
          {box.items.map((item) => (
            <motion.li
              key={item}
              variants={{ hidden: { opacity: 0, x: -12 }, shown: { opacity: 1, x: 0, transition: { duration: 0.6, ease: EASE } } }}
            >
              {item}
            </motion.li>
          ))}
        </motion.ul>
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
    document.title = 'Previous city boxes · Marlowby'
    window.scrollTo(0, 0)
    return () => {
      document.title = 'Marlowby: Explore Your City, One Box at a Time'
    }
  }, [])

  return (
    <section className="past" aria-labelledby="past-title">
      <header className="past__head">
        <motion.p className="past__eyebrow small-label" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
          The archive
        </motion.p>
        <h1 id="past-title" className="past__title">
          {['Previous', 'city', 'boxes'].map((w, i) => (
            <span key={w}>
              {i > 0 && ' '}
              <motion.span
                initial={{ opacity: 0, y: '0.4em' }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.1 + i * 0.08, ease: EASE }}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p
          className="past__lede"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
        >
          Every month, a new city. Here’s where the box has been.
        </motion.p>
        <motion.p className="past__note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.6 }}>
          Sample boxes for illustration. Contents describe the kinds of goods each city’s box holds.
        </motion.p>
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
        <a href="/#how" className="btn btn--ghost">
          How it works
        </a>
      </div>
    </section>
  )
}
