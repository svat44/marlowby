import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'motion/react'
import { UnboxingScene } from '../components/page/UnboxingScene'
import { PlanTour, TierCard, TOUR_ITEMS, tourScrollTop } from '../components/page/PlanTour'
import { usePageTitle } from '../components/page/usePageTitle'
import { PAST_BOXES } from '../data/pastBoxes'
import { PLANS, PLANS_NOTE, type Plan } from '../data/plans'
import './Plans.css'

type Row = {
  label: string
  values: Record<Plan['id'], string>
}

/** The same seven rows, in the same order, in every column: the columns are the comparison. */
const COMPARE_ROWS: Row[] = [
  { label: 'Local goods per box', values: { taster: '3 to 4', explorer: '5 to 6', resident: '7 to 8' } },
  { label: 'City guide card', values: { taster: 'Included', explorer: 'Included', resident: 'Included' } },
  { label: 'Cultural experience', values: { taster: 'Not included', explorer: 'Included', resident: 'Included' } },
  { label: 'Maker stories', values: { taster: 'Not included', explorer: 'Included', resident: 'Included' } },
  { label: 'Larger handmade piece', values: { taster: 'Not included', explorer: 'Not included', resident: 'Included' } },
  { label: 'Early look at next city', values: { taster: 'Not included', explorer: 'Not included', resident: 'Included' } },
  { label: 'U.S. shipping', values: { taster: 'Free', explorer: 'Free', resident: 'Free' } },
]

function PlanColumn({ plan }: { plan: Plan }) {
  const best = Boolean(plan.bestValue)
  return (
    <article className={`plan${best ? ' plan--best' : ''}`} aria-labelledby={`plan-${plan.id}`}>
      <header className="plan__head">
        <div className="plan__title">
          <h2 id={`plan-${plan.id}`}>{plan.name}</h2>
          {best && <p className="plan__flag">Best value</p>}
        </div>
        <p className="plan__price">
          <span className="plan__amount">${plan.price}</span> <span className="plan__per">a month</span>
        </p>
        <p className="plan__blurb">{plan.blurb}</p>
      </header>

      <dl className="plan__rows">
        {COMPARE_ROWS.map((row) => {
          const value = row.values[plan.id]
          return (
            <div key={row.label} className={`plan__row${value === 'Not included' ? ' plan__row--no' : ''}`}>
              <dt>{row.label}</dt>
              {/* "Not included" is drawn as a dash but still read out in full */}
              <dd>
                {value === 'Not included' ? (
                  <>
                    <span aria-hidden="true">–</span>
                    <span className="visually-hidden">Not included</span>
                  </>
                ) : (
                  value
                )}
              </dd>
            </div>
          )
        })}
      </dl>

      <footer className="plan__foot">
        <Link to={`/subscribe?plan=${plan.id}`} className="plan__choose">
          Choose {plan.name}
        </Link>
        {plan.why && <p className="plan__why">{plan.why.replace('Why it’s the best value: for', 'For')}</p>}
      </footer>
    </article>
  )
}

/** One plan, one open box: the lid lifts as it scrolls into view, the goods come out, the card says what it costs. */
function TierStage({ plan, step, total, hint, onHint }: { plan: Plan; step: number; total: number; hint: string; onHint: () => void }) {
  const reduce = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const items = TOUR_ITEMS[plan.id]
  const city = PAST_BOXES.find((c) => c.photo.file === items[0].id.replace(/-\d$/, '')) ?? PAST_BOXES[0]
  const [open, setOpen] = useState(Boolean(reduce))
  const [selected, setSelected] = useState('')
  const art = useRef<HTMLDivElement>(null)
  const item = items.find((i) => i.id === selected) ?? items[0]

  // the lid lifts by itself the first time the box is mostly on screen, slowly, so it reads as an arrival
  useEffect(() => {
    if (reduce) {
      setOpen(true)
      return
    }
    const el = art.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setOpen(true)
          watcher.disconnect()
        }
      },
      { threshold: 0.5 },
    )
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [reduce])

  return (
    <section className="tier" id={`tier-${plan.id}`} aria-labelledby={`tier-title-${plan.id}`}>
      <div className="tier__art">
        <div className="tier__scene" ref={art}>
          <UnboxingScene open={open} items={items} city={city.city} selected={item.id} onSelect={setSelected} onToggle={() => setOpen((o) => !o)} contentsId={`${uid}-goods`} />
        </div>
        <p className="tier__caption" aria-live="polite">
          <span>0{items.indexOf(item) + 1}</span> {item.name}, a sample from {city.city}
        </p>
      </div>

      <TierCard plan={plan} step={step} total={total} />

      <button type="button" className="tier__next" onClick={onHint}>
        {hint} <span aria-hidden="true">↓</span>
      </button>
    </section>
  )
}

const OPEN_QUESTIONS = [
  { title: 'When boxes ship', body: 'The day of the month each box leaves, and how long delivery takes.' },
  { title: 'Pausing and cancelling', body: 'How to skip a month, pause, or cancel, and by when.' },
  { title: 'Food and allergens', body: 'How food in a box is labelled, and what happens when an item can’t be included.' },
  { title: 'Returns and damaged boxes', body: 'What we do if a box arrives damaged or something is missing.' },
  { title: 'Getting in touch', body: 'A support email and reply times, published before launch.' },
]

export default function Plans() {
  usePageTitle('Plans and pricing')
  const reduce = useReducedMotion()
  const [view, setView] = useState<'tour' | 'compare'>('tour')
  const content = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
  // the pinned scroll tour needs room and motion; phones and reduced-motion get the plain stacked version
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 900px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 900px)')
    const update = () => setWide(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // switching views lands you at the top of the new one, with focus on it, so keyboard and screen-reader users follow along
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    toContent()
    content.current?.querySelector<HTMLElement>('[data-landing]')?.focus({ preventScroll: true })
  }, [view]) // eslint-disable-line react-hooks/exhaustive-deps

  // land exactly on the top edge (the site sets a scroll offset for the nav, which would clip the bottom of a full-screen section)
  const scrollToEl = (el: Element | null | undefined) => el && window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior })
  const toContent = () => {
    const tour = document.getElementById('tour')
    if (view === 'tour' && tour) window.scrollTo({ top: tourScrollTop(tour, 0, PLANS.length), behavior })
    else scrollToEl(content.current)
  }
  const toTier = (id: string) => scrollToEl(document.getElementById(`tier-${id}`))

  return (
    <div className="plans-ed">
      {/* Real footage of Chicago, Austin, Los Angeles and New York, graded to the brand's red and cream. Credits: docs/CREDITS.md */}
      <div className="plans-bg" aria-hidden="true">
        {reduce ? (
          <img src="/media/splash/splash-cities-poster.jpg" alt="" />
        ) : (
          <video src="/media/splash/splash-cities.mp4" poster="/media/splash/splash-cities-poster.jpg" muted autoPlay loop playsInline preload="metadata" tabIndex={-1} />
        )}
      </div>

      <section className="plans-splash" aria-labelledby="plans-title">
        <p className="plans-splash__eyebrow">Plans and pricing</p>
        <h1 className="plans-splash__title" id="plans-title">
          <span className="plans-splash__line" style={{ '--i': 0 } as CSSProperties}><span>Are you ready</span></span>{' '}
          <span className="plans-splash__line" style={{ '--i': 1 } as CSSProperties}><span>to travel</span></span>{' '}
          <span className="plans-splash__line" style={{ '--i': 2 } as CSSProperties}><span>the country?</span></span>
        </h1>
        <p className="plans-splash__note">{PLANS_NOTE}</p>
        <div className="plans-splash__actions">
          <button type="button" className="plans-splash__scroll" onClick={toContent}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v16M5 13l7 7 7-7" /></svg>
            Scroll down for pricing
          </button>
          <button type="button" className="plans-splash__go" onClick={() => setView(view === 'tour' ? 'compare' : 'tour')}>
            {view === 'tour' ? 'Compare all plans' : 'Tour the boxes'}
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 12h16M13 5l7 7-7 7" /></svg>
          </button>
        </div>
      </section>

      <div ref={content} className="plans-ed__content">
        {view === 'tour' ? (
          wide && !reduce ? (
            <PlanTour plans={PLANS} behavior={behavior} onCompare={() => setView('compare')} />
          ) : (
          PLANS.map((plan, i) => (
            <TierStage
              key={plan.id}
              plan={plan}
              step={i + 1}
              total={PLANS.length}
              hint={i < PLANS.length - 1 ? `Scroll down for ${PLANS[i + 1].name}` : 'Compare all three plans'}
              onHint={() => (i < PLANS.length - 1 ? toTier(PLANS[i + 1].id) : setView('compare'))}
            />
          ))
          )
        ) : (
          <section className="plans-ed__compare" aria-labelledby="compare-title">
            <header className="plans-ed__compare-head">
              <h2 id="compare-title" tabIndex={-1} data-landing>Choose how much city you want.</h2>
              <p>Every plan brings a new U.S. city to your door each month.</p>
              <button type="button" className="plans-ed__back" onClick={() => setView('tour')}>
                <span aria-hidden="true">←</span> Back to the box tour
              </button>
            </header>
            <div className="plans-ed__grid" role="group" aria-label="Plans">
              {PLANS.map((plan) => (
                <PlanColumn key={plan.id} plan={plan} />
              ))}
            </div>
          </section>
        )}

        <div className="plans-ed__gift">
          <p>
            Every plan can be a gift. Add the recipient when you sign up.
            <span> Prices are samples, billed monthly. Signing up here is a demo: no payment is taken.</span>
          </p>
          <Link to="/subscribe?gift=1" className="plans-ed__gift-link">
            Send a gift <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <section className="plans-ed__open" aria-labelledby="plans-open">
          <h2 id="plans-open">Still being decided</h2>
          <p className="plans-ed__open-note">Marlowby hasn’t launched yet. These answers come before the first box ships.</p>
          <ul>
            {OPEN_QUESTIONS.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
          <p className="plans-ed__more">
            Want to see how a box works first? <Link to="/how-it-works">How it works</Link>
          </p>
        </section>
      </div>
    </div>
  )
}
