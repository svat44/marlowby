import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { BoxRender } from './page/BoxRender'
import { ArrowRight } from './Icons'
import './Closing.css'

export default function Closing() {
  const reduce = useReducedMotion()
  return (
    <section className="closing" aria-labelledby="closing-title">
      <h2 id="closing-title" className="closing__title">
        Explore Your City,
        <span className="closing__serif"> One Box at a Time.</span>
      </h2>
      <motion.div
        className="closing__box"
        aria-hidden="true"
        initial={reduce ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* the shut box turns to follow the cursor */}
        <BoxRender size="clamp(260px, 34vw, 480px)" follow />
      </motion.div>
      <div className="closing__actions">
        <Link to="/subscribe" className="btn btn--primary closing__cta">
          Subscribe <ArrowRight />
        </Link>
        <a href="#how" className="btn btn--ghost">
          How it works
        </a>
      </div>
    </section>
  )
}
