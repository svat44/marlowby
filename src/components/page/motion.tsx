import type { ReactNode } from 'react'
import { motion, useScroll, useSpring, type HTMLMotionProps } from 'motion/react'

/** The homepage's ease: quick out of the gate, long soft landing. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const

/**
 * A heading whose words rise one after another from behind their own line,
 * the same move as the captions in the homepage story.
 */
export function Words({ text, delay = 0, now = false }: { text: string; delay?: number; now?: boolean }) {
  const words = text.split(' ')
  const trigger = now ? { animate: 'on' } : { whileInView: 'on', viewport: { once: true, amount: 0.6 } }
  return (
    <motion.span className="kit-words" initial="off" {...trigger}>
      {/* screen readers get the sentence whole; the animated words are for the eye */}
      <span className="sr-only">{text}</span>
      {words.map((word, i) => (
        // the space sits between the clipped boxes: inside an inline-block it would collapse
        <span key={i} aria-hidden="true">
          <span className="kit-words__word">
            <motion.span
              variants={{
                off: { y: '105%', rotate: 4, opacity: 0 },
                on: { y: 0, rotate: 0, opacity: 1, transition: { duration: 0.8, ease: EASE_OUT, delay: delay + i * 0.06 } },
              }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </motion.span>
  )
}

/** Small mono label with a coral rule that draws in under it, as on the homepage chapter titles. */
export function Chapter({ children, now = false }: { children: ReactNode; now?: boolean }) {
  const trigger = now ? { animate: 'on' } : { whileInView: 'on', viewport: { once: true, amount: 0.8 } }
  return (
    <motion.p className="kit-chapter" initial="off" {...trigger}>
      <motion.span variants={{ off: { opacity: 0, letterSpacing: '0.24em' }, on: { opacity: 1, letterSpacing: '0.12em', transition: { duration: 0.9, ease: EASE_OUT } } }}>
        {children}
      </motion.span>
      <motion.i
        aria-hidden="true"
        variants={{ off: { scaleX: 0 }, on: { scaleX: 1, transition: { duration: 0.7, delay: 0.2, ease: EASE_OUT } } }}
      />
    </motion.p>
  )
}

/** Fades and rises into place the first time it scrolls into view. */
export function Reveal({ delay = 0, y = 18, children, ...rest }: HTMLMotionProps<'div'> & { delay?: number; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay, ease: EASE_OUT }}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

/** The thin coral bar along the bottom of the screen that fills as you read, as on the homepage story. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })
  return <motion.div className="kit-progress" style={{ scaleX }} aria-hidden="true" />
}

/** Open columns joined by a top rule with a coral marker: for lists of ideas, where cards would be too heavy. */
export function RuleList({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ul className="page__rules">
      {items.map((item, i) => (
        <motion.li
          key={item.title}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7, delay: i * 0.08, ease: EASE_OUT }}
        >
          <h3>{item.title}</h3>
          <p>{item.body}</p>
        </motion.li>
      ))}
    </ul>
  )
}
