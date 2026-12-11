import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../../../components/page/usePageTitle'
import { useCollection, explored } from '../collection'
import { photo } from '../guides'
import { levelTitle, useStore, useXp } from '../store'
import { IconLock, PageHead, fmtDate } from '../ui'

const UsMap = lazy(() => import('./UsMap'))
const TILT = [-4, 3, -2, 5, -3, 2]
const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'M'

export default function PassportPage({ name }: { name: string }) {
  usePageTitle('Passport')
  const { cities, ownedCount } = useCollection()
  const s = useStore()
  const { level } = useXp()
  const [selected, setSelected] = useState<string | undefined>(cities.find((c) => c.owned)?.guide.slug)
  const sel = cities.find((c) => c.guide.slug === selected)
  const places = Object.values(s.visited).reduce((n, l) => n + l.length, 0)
  const aced = Object.entries(s.quiz).filter(([slug, n]) => n === (cities.find((c) => c.guide.slug === slug)?.guide.quiz.length ?? 5)).length
  const since = s.days[0] ? fmtDate(new Date(`${s.days[0]}T12:00:00`).getTime(), { month: 'long', year: 'numeric' }) : 'today'

  return (
    <div className="dpage">
      <PageHead title="Passport" meta={`${ownedCount} of ${cities.length} stamps`}>
        Every city you open gets a stamp. Fill the book, then fill in each city’s map.
      </PageHead>

      <div className="pbook">
        <section className="pbook__page pbook__id" aria-labelledby="pp-holder">
          <div className="pbook__photo" aria-hidden="true">{initials(name)}</div>
          <h2 id="pp-holder" className="pbook__name">{name}</h2>
          <dl className="pbook__facts">
            <div><dt>Rank</dt><dd>{levelTitle(level)}, level {level}</dd></div>
            <div><dt>Exploring since</dt><dd>{since}</dd></div>
            <div><dt>Places visited</dt><dd>{places}</dd></div>
            <div><dt>Quizzes aced</dt><dd>{aced}</dd></div>
            <div><dt>Postcards written</dt><dd>{s.postcards.length}</dd></div>
          </dl>
        </section>
        <section className="pbook__page pbook__stamps" aria-labelledby="pp-stamps">
          <h2 id="pp-stamps" className="visually-hidden">Stamps</h2>
          <ul className="pstamps">
            {cities.map((c, i) => {
              const g = c.guide
              return (
                <li key={g.slug}>
                  <Link
                    to={`/dashboard/cities/${g.slug}`}
                    className={`pstamp${c.owned ? ' is-open' : ''}`}
                    style={{ ['--tilt' as string]: `${TILT[i % TILT.length]}deg`, ['--city' as string]: g.box.accent }}
                  >
                    <span className="pstamp__art">{c.owned ? <img src={photo(g.slug, 480)} alt="" loading="lazy" /> : <IconLock className="dicon" />}</span>
                    <b className="pstamp__name">{g.name}</b>
                    <small className="pstamp__date">{c.owned ? (c.openedAt ? fmtDate(c.openedAt, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Open') : 'Sealed'}</small>
                    {c.owned && <span className="pstamp__cancel" aria-hidden="true">{g.state}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <section className="dcard pmap" aria-labelledby="pp-map">
        <div className="pmap__head">
          <h2 id="pp-map" className="dcard__title">Where your boxes come from</h2>
          <p className="legend"><span className="legend__dot legend__dot--open" />Open<span className="legend__dot" />Sealed</p>
        </div>
        <div className="pmap__grid">
          <Suspense fallback={<div className="usmap usmap--wait" />}>
            <UsMap cities={cities} selected={selected} onSelect={setSelected} />
          </Suspense>
          <aside className="pmap__info" aria-live="polite">
            {sel ? (
              <>
                <h3 className="pmap__city">{sel.guide.name}, {sel.guide.state}</h3>
                <p className="pmap__coords">{sel.guide.box.coords}</p>
                <p className="pmap__line">{sel.owned ? `${Math.round(explored(sel, s) * 100)}% explored. ${sel.guide.box.line}` : 'Sealed. Its code is on the card in the box.'}</p>
                <Link className={`btn ${sel.owned ? 'btn--forest' : 'btn--ghost'}`} to={`/dashboard/cities/${sel.guide.slug}`}>{sel.owned ? `Open ${sel.guide.name}` : 'Enter its code'}</Link>
              </>
            ) : (
              <p className="pmap__line">Pick a city on the map.</p>
            )}
          </aside>
        </div>
      </section>
    </div>
  )
}
