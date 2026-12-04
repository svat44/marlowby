import type { ReactNode } from 'react'
import { ScrollProgress } from './motion'

/**
 * The top of every page: the title, one plain line, and the page's main action right there, so nobody has to
 * scroll to act. It stays still: each page saves its motion for the one thing that is its own.
 * `art` puts a picture (usually the Marlowby box) beside the copy.
 */
export function PageHeader({
  title,
  lede,
  note,
  actions,
  art,
}: {
  title: string
  lede: string
  note?: string
  actions?: ReactNode
  art?: ReactNode
}) {
  const copy = (
    <div className="page__head-copy">
      <h1 className="page__title">{title}</h1>
      <p className="page__lede">{lede}</p>
      {actions && <div className="page__actions">{actions}</div>}
      {note && <p className="page__note page__head-note">{note}</p>}
    </div>
  )
  return (
    <>
      <ScrollProgress />
      <header className={`page__head${art ? ' page__head--split' : ''}`}>
        {copy}
        {art && (
          <div className="page__head-art">{art}</div>
        )}
      </header>
    </>
  )
}
