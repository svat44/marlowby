import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { ArrowRight } from '../components/Icons'
import './HowItWorks.css'

const EASE: [number, number, number, number] = [0.2, 0, 0, 1]

/** Calm entrance for each section: a fade and a 12px rise, no blur, no bounce. */
const REVEAL = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.5, ease: EASE },
}

const STEPS = [
  {
    title: 'Pick a plan',
    body: 'Choose how much of each city you want. You can give it as a gift.',
  },
  {
    title: 'We choose the city',
    body: 'Each month features a different U.S. city.',
  },
  {
    title: 'Local makers fill it',
    body: "The box is filled by that city's own small businesses: food, drinks, art and goods.",
  },
  {
    title: 'It ships to you',
    body: 'Your box leaves at the start of the month and ships free in the U.S.',
    tag: 'Sample shipping details',
  },
  {
    title: 'Open the city',
    body: "Meet the makers through their stories and try the month's cultural experience: a recipe, a playlist or a walking map.",
  },
]

const INSIDE = [
  {
    title: 'Local goods',
    body: "Food, drinks and small-batch products from the city's own businesses.",
  },
  {
    title: 'The people behind them',
    body: 'Short stories from each maker, about what they make and why.',
  },
  {
    title: 'A cultural experience',
    body: 'Something to cook, listen to or walk.',
  },
]

const FAQ = [
  {
    q: 'Can I skip a month?',
    a: 'Skipping and pausing are planned. Details will be posted with final plans.',
  },
  {
    q: 'Can I send it as a gift?',
    a: 'Yes. Gifts are available on every plan.',
  },
  {
    q: 'Where do you ship?',
    a: 'Boxes ship within the U.S. only, for now.',
  },
  {
    q: 'Which city is next?',
    a: 'The next city is revealed each month, not before.',
  },
]

export default function HowItWorks() {
  usePageTitle('How it works')

  return (
    <div className="page how">
      <PageHeader
        eyebrow="How it works"
        title="From a city to your door, every month"
        lede="Pick a plan, and each month a new U.S. city arrives in one box."
      />

      <motion.section className="page__section" {...REVEAL} aria-labelledby="how-journey">
        <h2 className="page__h2" id="how-journey">
          The journey of a box
        </h2>
        <ol className="how__steps">
          {STEPS.map((step, i) => (
            <li className="how__step" key={step.title}>
              <div className="card">
                <p className="how__num">{String(i + 1).padStart(2, '0')}</p>
                <h3>
                  {step.title}
                  {step.tag && <span className="how__tag">{step.tag}</span>}
                </h3>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </motion.section>

      <motion.section className="page__section" {...REVEAL} aria-labelledby="how-inside">
        <h2 className="page__h2" id="how-inside">
          What's inside every box
        </h2>
        <div className="page__grid-3">
          {INSIDE.map((item) => (
            <div className="card card--dark how__dark" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
      </motion.section>

      <motion.section className="page__section" {...REVEAL} aria-labelledby="how-questions">
        <h2 className="page__h2" id="how-questions">
          Questions
        </h2>
        <div className="how__faq">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </motion.section>

      <div className="page__actions">
        <Link to="/plans" className="btn btn--primary">
          See plans <ArrowRight className="how__arrow" />
        </Link>
        <Link to="/cities" className="btn btn--ghost">
          Featured cities
        </Link>
      </div>
    </div>
  )
}
