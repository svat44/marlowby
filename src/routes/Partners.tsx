import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { EASE_OUT, Reveal, RuleList, Words } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import { PARTNERS, PARTNERS_NOTE } from '../data/partners'
import './Partners.css'

const CRITERIA = [
  { title: 'Local and independent', body: 'Owned and run in the featured city, not a chain passing through.' },
  { title: 'Made, grown or roasted there', body: 'Products with real local roots, made or grown close to home.' },
  { title: 'Fair to work with', body: 'Paid on time, at fair wholesale prices.' },
]

// Cities in the order they first appear in PARTNERS
const CITIES = Array.from(new Set(PARTNERS.map((p) => p.city)))

export default function Partners() {
  usePageTitle('Local partners')

  return (
    <div className="page partners">
      <PageHeader
        eyebrow="Local partners"
        title="The makers behind every box"
        lede="Each box is filled by the small businesses that make its city what it is."
        note={PARTNERS_NOTE}
      />

      <section className="page__section" aria-labelledby="partners-criteria">
        <h2 id="partners-criteria" className="page__h2">
          <Words text="What we look for" />
        </h2>
        <RuleList items={CRITERIA} />
      </section>

      <section className="page__section" aria-labelledby="partners-profiles">
        <h2 id="partners-profiles" className="page__h2">
          <Words text="Who fills a box" />
        </h2>
        {CITIES.map((city) => (
          <div key={city} className="partners__city">
            <h3 className="partners__city-name">{city}</h3>
            <div className="rule-columns rule-columns--on-dark">
              {PARTNERS.filter((p) => p.city === city).map((p, i) => (
                <motion.article
                  key={p.kind}
                  className="partners__card"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, delay: i * 0.07, ease: EASE_OUT }}
                >
                  <h4>{p.kind}</h4>
                  <p>{p.makes}</p>
                  <p className="partners__box small-label">In the box: {p.inBox}</p>
                </motion.article>
              ))}
            </div>
          </div>
        ))}
        <p className="page__note partners__apply">
          Run a small business? Partner applications open with the first featured cities.
        </p>
      </section>

      <Reveal className="cta-band">
        <p className="cta-band__title">Taste a city through its makers</p>
        <div className="cta-band__actions">
          <Link to="/plans" className="btn btn--primary">
            See plans <ArrowRight />
          </Link>
          <Link to="/cities" className="btn btn--ink">
            Featured cities
          </Link>
        </div>
      </Reveal>
    </div>
  )
}
