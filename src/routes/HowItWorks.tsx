import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import TurnStage from '../components/page/TurnStage'
import { EASE_OUT } from '../components/page/motion'
import { PackingList } from '../components/page/PackingList'
import { ArrowRight } from '../components/Icons'
import './HowItWorks.css'

/** Which frame of the box's turn each step shows: the box rolls round a little further with every step. */
type Step = { title: string; body: string; tag?: string; frame: number }

/** Each step turns the box on the left, so the box acts the story out. */
const STEPS: Step[] = [
  {
    title: 'Pick a plan',
    body: 'Pick a smaller box or a bigger one. Any plan can be sent as a gift.',
    frame: 4,
  },
  {
    title: 'We choose the city',
    body: 'Every month is a different U.S. city. You find out which one when your box ships.',
    frame: 16,
  },
  {
    title: 'Local makers fill it',
    body: 'The box is filled by that city’s own small businesses: food, drinks, art and goods made there.',
    frame: 28,
  },
  {
    title: 'It ships to you',
    body: 'In the plan, your box leaves at the start of the month and ships free anywhere in the U.S.',
    tag: 'Sample shipping details',
    frame: 40,
  },
  {
    title: 'Open the city',
    body: 'Read who made what, then cook the recipe on the back of the guide card.',
    frame: 52,
  },
]

const INSIDE = [
  { title: 'Things made there', body: 'Mostly food and drink, plus one thing to keep.' },
  { title: 'A card for each maker', body: 'Who they are and why they work in that city.' },
  { title: 'A city guide card', body: 'Where to eat and walk if you ever go.' },
  { title: 'Something to do at home', body: 'Usually a recipe that uses what’s in the box.' },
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
  const reduce = useReducedMotion()
  const go = (i: number) => refs.current[i]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })

  return (
    <div className="page page--paper how">
      <PageHeader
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
          How a box travels
        </h2>

        <div className="how__stage">
          <TurnStage className="how__box" style={{ width: 'clamp(260px, 36vw, 520px)', height: 'auto' }} frame={STEPS[active].frame} label={`The red Marlowby box, turned a little further for step ${active + 1}: ${STEPS[active].title}`} />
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
          What’s inside every box
        </h2>
        <PackingList
          className="how__inside-list"
          items={INSIDE.map((thing) => (
            <>
              <strong>{thing.title}.</strong> {thing.body}
            </>
          ))}
        />
      </section>

      <section className="page__section how__faq" aria-labelledby="how-questions">
        <h2 className="page__h2" id="how-questions">
          Questions
        </h2>
        <div>
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="cta-band">
        <p className="cta-band__title">Ready for your first city?</p>
        <div className="cta-band__actions">
          <Link to="/subscribe" className="btn btn--primary">
            Start my box <ArrowRight />
          </Link>
          <Link to="/plans" className="btn btn--ink">
            Compare plans
          </Link>
        </div>
      </div>
    </div>
  )
}
