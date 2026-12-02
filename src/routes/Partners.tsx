import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { ArrowRight } from '../components/Icons'
import { PARTNERS, PARTNERS_NOTE } from '../data/partners'
import './Partners.css'

const CRITERIA = [
  {
    title: 'Local and independent',
    body: 'We look for businesses owned and run in the featured city.',
  },
  {
    title: 'Made, grown or roasted there',
    body: 'We look for products with real local roots, made or grown close to home.',
  },
  {
    title: 'Fair to work with',
    body: 'We look for partners who are paid on time at fair wholesale prices.',
  },
]

// Cities in the order they first appear in PARTNERS
const CITIES = Array.from(new Set(PARTNERS.map((p) => p.city)))

export default function Partners() {
  usePageTitle('Local partners')

  return (
    <section className="page partners">
      <PageHeader
        eyebrow="Local partners"
        title="The makers behind every box"
        lede="Each box is filled by the small businesses that make its city what it is."
        note={PARTNERS_NOTE}
      />

      <section className="page__section" aria-labelledby="partners-criteria">
        <h2 id="partners-criteria" className="page__h2">
          How we choose partners
        </h2>
        <div className="page__grid-3">
          {CRITERIA.map((c) => (
            <article key={c.title} className="card card--dark">
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="page__section" aria-labelledby="partners-profiles">
        <h2 id="partners-profiles" className="page__h2">
          Partner profiles
        </h2>
        {CITIES.map((city) => (
          <div key={city} className="partners__city">
            <h3 className="partners__city-name">{city}</h3>
            <div className="page__grid-3">
              {PARTNERS.filter((p) => p.city === city).map((p) => (
                <article key={p.kind} className="card partners__card">
                  <h4>{p.kind}</h4>
                  <p>{p.makes}</p>
                  <p className="partners__box mono">In the box: {p.inBox}</p>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="page__section" aria-labelledby="partners-apply">
        <h2 id="partners-apply" className="page__h2">
          Run a small business?
        </h2>
        <div className="card partners__cta-card">
          <h3 className="partners__cta-title">Want to be in a Marlowby box?</h3>
          <p>Partner applications will open with our first featured cities.</p>
          <Link to="/about" className="btn partners__cta">
            About Marlowby
          </Link>
        </div>
      </section>

      <div className="page__actions">
        <Link to="/plans" className="btn btn--primary">
          See plans <ArrowRight />
        </Link>
      </div>
    </section>
  )
}
