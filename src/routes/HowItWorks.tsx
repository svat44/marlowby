import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { MiniBox, type MiniBoxProps } from '../components/page/MiniBox'
import { EASE_OUT, Reveal, RuleList, Words } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import './HowItWorks.css'

type Step = { title: string; body: string; tag?: string; box: Omit<MiniBoxProps, 'size'> }

const LABEL = { no: 'No. 007' }

/** Each step also says what the box is doing, so the box on the left acts the story out. */
const STEPS: Step[] = [
  {
    title: 'Pick a plan',
    body: 'Choose how much of each city you want: a small taste, the full box, or the box with extras. Any plan can be a gift.',
    box: { ...LABEL, city: 'Your plan', coords: 'Taster · Explorer · Resident', spin: -32 },
  },
  {
    title: 'We choose the city',
    body: 'Every month is a different U.S. city. You find out which one when your box ships.',
    box: { ...LABEL, city: 'New York, NY', coords: '40.7128° N · 74.0060° W', spin: -14 },
  },
  {
    title: 'Local makers fill it',
    body: 'The box is filled by that city’s own small businesses: food, drinks, art and goods made there.',
    box: { ...LABEL, city: 'New York, NY', coords: '40.7128° N · 74.0060° W', open: true, goods: ['Coffee', 'Bakery', 'Spices', 'Print', 'Map'], spin: -22 },
  },
  {
    title: 'It ships to you',
    body: 'Your box leaves at the start of the month and ships free anywhere in the U.S.',
    tag: 'Sample shipping details',
    box: { ...LABEL, city: 'New York, NY', coords: 'On its way to you', spin: 18, slide: 0.12 },
  },
  {
    title: 'Open the city',
    body: 'Meet the makers through their stories, then try the month’s experience: a recipe, a playlist or a walk.',
    box: { ...LABEL, city: 'New York, NY', coords: '40.7128° N · 74.0060° W', open: true, greeting: 'New York.', goods: ['Coffee', 'Bakery', 'Spices', 'Print', 'Map'], spin: -26 },
  },
]

const INSIDE = [
  { title: 'Local goods', body: 'Food, drinks and small-batch things from the city’s own businesses.' },
  { title: 'The people behind them', body: 'A short story from each maker: what they make, and why there.' },
  { title: 'A way to experience it', body: 'Something to cook, listen to or walk, so the city is more than a box.' },
]

const FAQ = [
  { q: 'Can I skip a month?', a: 'Skipping and pausing are planned. Details will be posted with final plans.' },
  { q: 'Can I send it as a gift?', a: 'Yes. Every plan can be a gift. Add the recipient when you sign up.' },
  { q: 'Where do you ship?', a: 'Anywhere in the U.S., for now.' },
  { q: 'Which city is next?', a: 'Each month’s city is revealed when the box ships.' },
]

/** Which step sits in the middle of the screen. */
function useActiveStep(count: number) {
  const refs = useRef<(HTMLLIElement | null)[]>([])
  const [active, setActive] = useState(0)
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step))
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.slice(0, count).forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [count])
  return { refs, active }
}

export default function HowItWorks() {
  usePageTitle('How it works')
  const { refs, active } = useActiveStep(STEPS.length)
  const go = (i: number) => refs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' })

  return (
    <div className="page how">
      <PageHeader
        eyebrow="How it works"
        title="A new city at your door, every month"
        lede="Five steps from a city’s small businesses to your kitchen table."
        actions={
          <>
            <Link to="/plans" className="btn btn--primary">
              See plans <ArrowRight />
            </Link>
            <Link to="/subscribe" className="btn btn--ghost">
              Start my box
            </Link>
          </>
        }
      />

      <section className="how__story page__section" aria-labelledby="how-story">
        <h2 className="sr-only" id="how-story">
          The journey of a box
        </h2>

        <div className="how__stage">
          <MiniBox size="clamp(150px, 22vw, 320px)" {...STEPS[active].box} />
          <nav className="how__ticks" aria-label="Steps">
            {STEPS.map((s, i) => (
              <button key={s.title} type="button" aria-current={active === i ? 'step' : undefined} onClick={() => go(i)}>
                <span className="sr-only">
                  Step {i + 1}: {s.title}
                </span>
                <i aria-hidden="true" />
              </button>
            ))}
          </nav>
        </div>

        <ol className="how__steps">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              ref={(el) => {
                refs.current[i] = el
              }}
              data-step={i}
              className={`how__step${active === i ? ' is-on' : ''}`}
            >
              <span className="how__num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="how__title">{step.title}</h3>
              <motion.i
                className="how__rule"
                aria-hidden="true"
                animate={{ scaleX: active === i ? 1 : 0 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
              />
              <p className="how__body">{step.body}</p>
              {step.tag && <p className="how__tag">{step.tag}</p>}
            </li>
          ))}
        </ol>
      </section>

      <section className="page__section how__inside" aria-labelledby="how-inside">
        <h2 className="page__h2" id="how-inside">
          <Words text="What’s inside every box" />
        </h2>
        <RuleList items={INSIDE} />
      </section>

      <section className="page__section how__faq" aria-labelledby="how-questions">
        <h2 className="page__h2" id="how-questions">
          <Words text="Questions" />
        </h2>
        <Reveal>
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </Reveal>
      </section>

      <Reveal className="cta-band">
        <p className="cta-band__title">Ready for your first city?</p>
        <div className="cta-band__actions">
          <Link to="/subscribe" className="btn btn--primary">
            Start my box <ArrowRight />
          </Link>
          <Link to="/plans" className="btn btn--ink">
            Compare plans
          </Link>
        </div>
      </Reveal>
    </div>
  )
}
