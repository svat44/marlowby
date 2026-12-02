import { motion } from 'motion/react'

export function PageHeader({
  eyebrow,
  title,
  lede,
  note,
}: {
  eyebrow: string
  title: string
  lede: string
  note?: string
}) {
  return (
    <motion.header
      className="page__head"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
    >
      <p className="page__eyebrow">{eyebrow}</p>
      <h1 className="page__title">{title}</h1>
      <p className="page__lede">{lede}</p>
      {note && <p className="page__note">{note}</p>}
    </motion.header>
  )
}
