import { motion, useScroll, useSpring } from 'motion/react'

/** The homepage's ease: quick out of the gate, long soft landing. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const

/** The thin coral bar along the bottom of the screen that fills as you read, as on the homepage story. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })
  return <motion.div className="kit-progress" style={{ scaleX }} aria-hidden="true" />
}

/** Open columns joined by a top rule: for lists of ideas, where cards would be too heavy. Each item rises in once as it scrolls into view. */
export function RuleList({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ul className="page__rules">
      {items.map((item, i) => (
        <motion.li
          key={item.title}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '0px 0px -5% 0px' }}
          transition={{ duration: 0.5, ease: EASE_OUT, delay: (i % 3) * 0.07 }}
        >
          <h3>{item.title}</h3>
          <p>{item.body}</p>
        </motion.li>
      ))}
    </ul>
  )
}
