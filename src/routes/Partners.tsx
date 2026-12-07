import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { RuleList } from '../components/page/motion'
import { RouteLeg } from '../components/page/RouteLeg'
import { ArrowRight } from '../components/Icons'
import { PARTNERS, PARTNERS_NOTE } from '../data/partners'
import './Partners.css'

const CRITERIA = [
  {
    title: 'They live there, and so does the work',
    body: 'Owned by people in the featured city, and the thing in the box is made, grown or roasted there. A chain with a store downtown doesn’t count.',
  },
  { title: 'We’ll pay them properly', body: 'The plan: wholesale prices they set, paid on time. No partnerships exist yet.' },
]

// Cities in the order they first appear in PARTNERS
const CITIES = Array.from(new Set(PARTNERS.map((p) => p.city)))

export default function Partners() {
  usePageTitle('Local partners')

  return (
    <div className="page partners">
      <PageHeader
        title="The kind of makers who would fill a box"
        lede="Example profiles of the small businesses we want in each city’s box. None of them are real partners yet."
        note={PARTNERS_NOTE}
      />

      <section className="page__section" aria-labelledby="partners-criteria">
        <h2 id="partners-criteria" className="page__h2">
          What we look for
        </h2>
        <RuleList items={CRITERIA} />
      </section>

      <section className="page__section" aria-labelledby="partners-profiles">
        <h2 id="partners-profiles" className="page__h2">
          Example makers, city by city
        </h2>
        {CITIES.map((city) => (
          <div key={city} className="partners__city">
            <RouteLeg city={city} />
            <h3 className="partners__city-name">{city}</h3>
            <div
              className="rule-columns rule-columns--on-dark"
              style={{ '--columns': PARTNERS.filter((p) => p.city === city).length } as React.CSSProperties}
            >
              {PARTNERS.filter((p) => p.city === city).map((p) => (
                <article key={p.kind} className="partners__card">
                  <h4>{p.kind}</h4>
                  <p>{p.makes}</p>
                  <p className="partners__box small-label">In the box: {p.inBox}</p>
                </article>
              ))}
            </div>
          </div>
        ))}
        <p className="page__note partners__apply">
          Run a small business? Partner applications open with the first featured cities.
        </p>
      </section>

      <div className="cta-band">
        <p className="cta-band__title">Taste a city through its makers</p>
        <div className="cta-band__actions">
          <Link to="/plans" className="btn btn--primary">
            See plans <ArrowRight />
          </Link>
          <Link to="/cities" className="btn btn--ink">
            Sample cities
          </Link>
        </div>
      </div>
    </div>
  )
}
