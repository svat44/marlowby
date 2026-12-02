import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { ArrowRight } from '../components/Icons'
import './About.css'

const reveal = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.5, ease: [0.2, 0, 0, 1] as [number, number, number, number] },
}

const values = [
  {
    title: 'Small businesses first',
    body: 'Every item in a box comes from an independent local business.',
  },
  {
    title: 'Real places, told honestly',
    body: 'We name what is real and label what is a sample, so you always know which is which.',
  },
  {
    title: 'Something to do, not just own',
    body: 'Every box includes a way to experience the city: a recipe, a playlist, a walk.',
  },
]

const commitments = [
  'We buy from each partner at fair wholesale prices.',
  "We tell each maker's story in the box, so subscribers know who they're supporting.",
  'We plan to feature a different city every month, so the support moves around the country.',
]

export default function About() {
  usePageTitle('About and mission')

  return (
    <div className="page about">
      <PageHeader
        eyebrow="About Marlowby"
        title="Explore your city, one box at a time"
        lede="Marlowby brings a different U.S. city to your door every month, through the small businesses that make it what it is."
      />

      <motion.section className="page__section" aria-labelledby="about-mission" {...reveal}>
        <h2 id="about-mission" className="page__h2">
          Our mission
        </h2>
        <p className="about__lead">
          A city is more than its landmarks. It&rsquo;s the bakery on the corner, the roaster down
          the street and the artist two blocks over. Marlowby exists to share those places with
          people who can&rsquo;t visit yet, and to send real business their way.
        </p>
      </motion.section>

      <motion.section className="page__section" aria-labelledby="about-care" {...reveal}>
        <h2 id="about-care" className="page__h2">
          What we care about
        </h2>
        <div className="page__grid-3">
          {values.map((v) => (
            <article key={v.title} className="card">
              <h3>{v.title}</h3>
              <p>{v.body}</p>
            </article>
          ))}
        </div>
      </motion.section>

      <motion.section className="page__section" aria-labelledby="about-community" {...reveal}>
        <h2 id="about-community" className="page__h2">
          How Marlowby supports local communities
        </h2>
        <ol className="about__list">
          {commitments.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        <p className="page__note">These are Marlowby&rsquo;s commitments as we launch.</p>
      </motion.section>

      <motion.section className="page__section" aria-labelledby="about-who" {...reveal}>
        <h2 id="about-who" className="page__h2">
          Who we are
        </h2>
        <div className="card card--dark about__who">
          <p>
            Marlowby is a student team project created for the BPA Website Design and Development
            event.
          </p>
          <p className="about__slogan">Marlowby: Explore Your City, One Box at a Time.</p>
        </div>
      </motion.section>

      <motion.div className="page__actions" {...reveal}>
        <Link to="/plans" className="btn btn--primary">
          See plans <ArrowRight />
        </Link>
        <Link to="/partners" className="btn btn--ghost">
          Meet the partners
        </Link>
      </motion.div>
    </div>
  )
}
