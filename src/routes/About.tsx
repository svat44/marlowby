import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { BoxRender } from '../components/page/BoxRender'
import { RuleList } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import './About.css'

const VALUES = [
  {
    title: 'Small businesses first',
    body: 'Everything in a box comes from an independent business in that month’s city. No chains, and no warehouse filler to make the box look full.',
  },
  {
    title: 'Honest about what’s real',
    body: 'We haven’t shipped a box yet. Until we do, the cities, makers and prices on this site are samples, and every page says so.',
  },
]

const COMMITMENTS = [
  'We buy from each partner at fair wholesale prices.',
  'We tell each maker’s story in the box, so you know who you’re supporting.',
  'We feature a different city every month, so the support moves around the country.',
  'If a maker runs short, we tell you and swap in another maker from the same city. We don’t pad the box.',
]

export default function About() {
  usePageTitle('About and mission')

  return (
    <div className="page about">
      <PageHeader
        title="A city is more than its landmarks"
        lede="The best part of a city is usually a small shop you’d only find by walking past it. Marlowby packs a few of those shops into a box for people who can’t visit, and the shops get paid for it."
        art={<BoxRender size="clamp(240px, 30vw, 440px)" open />}
      />

      <section className="page__section" aria-labelledby="about-care">
        <h2 id="about-care" className="page__h2">
          What we care about
        </h2>
        <RuleList items={VALUES} />
      </section>

      <section className="page__section" aria-labelledby="about-community">
        <h2 id="about-community" className="page__h2">
          How the box gives back
        </h2>
        <div>
          <ol className="about__list">
            {COMMITMENTS.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
          <p className="page__note">These are Marlowby’s commitments as we launch.</p>
        </div>
      </section>

      <section className="page__section about__who" aria-labelledby="about-who">
        <h2 id="about-who" className="page__h2">
          Who we are
        </h2>
        <div>
          <p className="about__lead">Marlowby is a student team project created for the BPA Website Design and Development event.</p>
          <p className="about__slogan">Marlowby: Explore Your City, One Box at a Time.</p>
        </div>
      </section>

      <div className="cta-band">
        <p className="cta-band__title">Start with one city</p>
        <div className="cta-band__actions">
          <Link to="/plans" className="btn btn--primary">
            See plans <ArrowRight />
          </Link>
          <Link to="/partners" className="btn btn--ink">
            Meet the makers
          </Link>
        </div>
      </div>
    </div>
  )
}
