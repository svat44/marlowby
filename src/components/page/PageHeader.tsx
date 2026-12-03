import type { ReactNode } from 'react'
import { Chapter, Reveal, ScrollProgress, Words } from './motion'

/**
 * The top of every page: chapter label, a title whose words rise in, one plain line,
 * and the page's main action right there, so nobody has to scroll to act.
 * `art` puts a picture (usually the Marlowby box) beside the copy.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  note,
  actions,
  art,
}: {
  eyebrow: string
  title: string
  lede: string
  note?: string
  actions?: ReactNode
  art?: ReactNode
}) {
  const copy = (
    <div className="page__head-copy">
      <Chapter now>{eyebrow}</Chapter>
      <h1 className="page__title">
        <Words text={title} now delay={0.1} />
      </h1>
      <Reveal delay={0.35} y={12}>
        <p className="page__lede">{lede}</p>
      </Reveal>
      {(actions || note) && (
        <Reveal delay={0.5} y={12}>
          {actions && <div className="page__actions">{actions}</div>}
          {note && <p className="page__note page__head-note">{note}</p>}
        </Reveal>
      )}
    </div>
  )
  return (
    <>
      <ScrollProgress />
      <header className={`page__head${art ? ' page__head--split' : ''}`}>
        {copy}
        {art && (
          <Reveal delay={0.2} y={24} className="page__head-art">
            {art}
          </Reveal>
        )}
      </header>
    </>
  )
}
