import { lazy, Suspense, useState } from 'react'
import { CITIES, type CityInfo } from '../data'
import { IconPin, SectionHead } from '../ui'

const UsMap = lazy(() => import('./UsMap'))

export default function Explore() {
  const [sel, setSel] = useState<CityInfo>(CITIES.find((c) => c.received) ?? CITIES[0])
  const got = !!sel.received
  return (
    <div className="dsec">
      <SectionHead eyebrow="Explore" title="The Marlowby map" text="Filled dots are cities you have received. Hollow dots are still mysteries. Tap a dot to peek." />
      <div className="xgrid">
        <div className="dcard xmap">
          <Suspense fallback={<p className="dcard__text">Loading map…</p>}><UsMap selected={sel.id} onSelect={setSel} /></Suspense>
        </div>
        <aside className="dcard xinfo" style={{ ['--city' as string]: sel.accent }} aria-live="polite">
          <span className="xinfo__emoji" aria-hidden="true">{got ? sel.emoji : '?'}</span>
          <h3 className="dcard__title">{got ? sel.city : 'Mystery city'}</h3>
          <p className="dcard__eyebrow"><IconPin className="dicon" /> {got ? `${sel.state} · received ${sel.received}` : 'Locked'}</p>
          <p className="dcard__text">{got ? sel.line : 'Could be your next box. Cities stay hidden until the box arrives.'}</p>
          {got && <ul className="xinfo__items">{sel.items.map((i) => <li key={i}>{i}</li>)}</ul>}
        </aside>
      </div>
    </div>
  )
}
