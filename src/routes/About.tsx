import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { MiniBox } from '../components/page/MiniBox'
import { Reveal, RuleList, Words } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import './About.css'

const VALUES = [
  { title: 'Small businesses first', body: 'Every item in a box comes from an independent local business.' },
  { title: 'Real places, told honestly', body: 'We name what is real and label what is a sample, so you always know which is which.' },
  { title: 'Something to do, not just own', body: 'Every box includes a way to experience the city: a recipe, a playlist, a walk.' },
]

const COMMITMENTS = [
  'We buy from each partner at fair wholesale prices.',
  'We tell each maker’s story in the box, so you know who you’re supporting.',
  'We feature a different city every month, so the support moves around the country.',
]

export default function About() {
  usePageTitle('About and mission')

  return (
    <div className="page about">
      <PageHeader
        eyebrow="About Marlowby"
        title="A city is more than its landmarks"
        lede="It’s the bakery on the corner, the roaster down the street and the artist two blocks over. Marlowby brings those places to people who can’t visit yet, and sends real business their way."
        art={<MiniBox size="clamp(170px, 22vw, 300px)" open no="No. 001" city="Your city" coords="One box at a time" greeting="Hello." goods={['Bakery', 'Coffee', 'Print', 'Spices', 'Map']} spin={-24} />}
      />

      <section className="page__section" aria-labelledby="about-care">
        <h2 id="about-care" className="page__h2">
          <Words text="What we care about" />
        </h2>
        <RuleList items={VALUES} />
      </section>

      <section className="page__section" aria-labelledby="about-community">
        <h2 id="about-community" className="page__h2">
          <Words text="How the box gives back" />
        </h2>
        <Reveal>
          <ol className="about__list">
            {COMMITMENTS.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ol>
          <p className="page__note">These are Marlowby’s commitments as we launch.</p>
        </Reveal>
      </section>

      <section className="page__section about__who" aria-labelledby="about-who">
        <h2 id="about-who" className="page__h2">
          <Words text="Who we are" />
        </h2>
        <Reveal>
          <p className="about__lead">Marlowby is a student team project created for the BPA Website Design and Development event.</p>
          <p className="about__slogan">Marlowby: Explore Your City, One Box at a Time.</p>
        </Reveal>
      </section>

      <Reveal className="cta-band">
        <p className="cta-band__title">Start with one city</p>
        <div className="cta-band__actions">
          <Link to="/plans" className="btn btn--primary">
            See plans <ArrowRight />
          </Link>
          <Link to="/partners" className="btn btn--ink">
            Meet the makers
          </Link>
        </div>
      </Reveal>
    </div>
  )
}
