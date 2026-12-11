import { Link, useNavigate } from 'react-router-dom'
import { usePageTitle } from '../../../components/page/usePageTitle'
import { useCollection, explored } from '../collection'
import { CodeForm } from '../CodeForm'
import { photo, photoSet } from '../guides'
import { useStore } from '../store'
import { Bar, IconLock, PageHead, fmtDate } from '../ui'

export default function CitiesPage() {
  usePageTitle('Your cities')
  const { cities, ownedCount } = useCollection()
  const s = useStore()
  const navigate = useNavigate()
  return (
    <div className="dpage">
      <PageHead title="Your cities" meta={`${ownedCount} of ${cities.length} open`}>
        Each box carries a code on the card under its lid. Enter it to open that city: places to go, missions, a quiz and a postcard to send.
      </PageHead>

      {ownedCount < cities.length && (
        <section className="dcard codecard" aria-labelledby="have-box">
          <h2 id="have-box" className="dcard__title">Have a box in hand?</h2>
          <CodeForm onOpened={({ city, xp }) => navigate(`/dashboard/cities/${city.guide.slug}`, { state: { opened: true, xp } })} />
        </section>
      )}

      <ul className="cgrid">
        {cities.map((c) => {
          const g = c.guide
          const pct = explored(c, s)
          return (
            <li key={g.slug}>
              <Link to={`/dashboard/cities/${g.slug}`} className={`ctile${c.owned ? ' is-open' : ' is-sealed'}`} style={{ ['--city' as string]: g.box.accent }}>
                <span className="ctile__media">
                  <img src={photo(g.slug, 960)} srcSet={photoSet(g.slug)} sizes="(min-width: 1100px) 360px, (min-width: 700px) 45vw, 100vw" alt="" loading="lazy" />
                  {!c.owned && <span className="ctile__lock"><IconLock className="dicon" /></span>}
                </span>
                <span className="ctile__body">
                  <span className="ctile__name">{g.name}</span>
                  <span className="ctile__meta">{g.state} · {g.box.month} box</span>
                  <span className="ctile__line">{c.owned ? g.box.line : 'Sealed. Enter its code to open the guide.'}</span>
                  {c.owned ? (
                    <span className="ctile__progress">
                      <Bar value={pct} label={`${g.name}: ${Math.round(pct * 100)}% explored`} />
                      <span>{Math.round(pct * 100)}% explored{c.openedAt ? ` · opened ${fmtDate(c.openedAt, { month: 'short', day: 'numeric' })}` : ''}</span>
                    </span>
                  ) : (
                    <span className="ctile__cta">Enter code</span>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="dpage__note">These are the six sample cities. Places named in each guide are public landmarks, listed for orientation; Marlowby isn’t affiliated with them.</p>
    </div>
  )
}
