import { useState } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { MiniBox } from '../components/page/MiniBox'
import { EASE_OUT, Reveal, Words } from '../components/page/motion'
import { ArrowRight } from '../components/Icons'
import { usePageTitle } from '../components/page/usePageTitle'
import { PLANS, PLANS_NOTE, type Plan } from '../data/plans'
import './Plans.css'

type Row = {
  label: string
  values: Record<Plan['id'], string>
}

const COMPARE_ROWS: Row[] = [
  {
    label: 'Local goods per box',
    values: { taster: '3 to 4', explorer: '5 to 6', resident: '7 to 8' },
  },
  {
    label: 'City guide card',
    values: { taster: 'Included', explorer: 'Included', resident: 'Included' },
  },
  {
    label: 'Cultural experience',
    values: { taster: 'Not included', explorer: 'Included', resident: 'Included' },
  },
  {
    label: 'Maker stories',
    values: { taster: 'Not included', explorer: 'Included', resident: 'Included' },
  },
  {
    label: 'Larger handmade piece',
    values: { taster: 'Not included', explorer: 'Not included', resident: 'Included' },
  },
  {
    label: 'Early look at next city',
    values: { taster: 'Not included', explorer: 'Not included', resident: 'Included' },
  },
  {
    label: 'U.S. shipping',
    values: { taster: 'Free', explorer: 'Free', resident: 'Free' },
  },
]

/** Each tier is a bigger box with more inside; pointing at a card opens it. */
const BOX: Record<Plan['id'], { size: string; goods: string[]; count: string }> = {
  taster: { size: 'clamp(92px, 8vw, 118px)', goods: ['Snack', 'Coffee', 'Guide'], count: '3 to 4 goods' },
  explorer: { size: 'clamp(112px, 10vw, 146px)', goods: ['Coffee', 'Bakery', 'Spices', 'Print', 'Map'], count: '5 to 6 goods' },
  resident: { size: 'clamp(132px, 12vw, 176px)', goods: ['Ceramic', 'Coffee', 'Bakery', 'Spices', 'Map'], count: '7 to 8 goods' },
}

function PlanCard({ plan, i }: { plan: Plan; i: number }) {
  const best = Boolean(plan.bestValue)
  const box = BOX[plan.id]
  const [open, setOpen] = useState(false)
  return (
    <motion.article
      className={`card plans__card${best ? ' plans__card--best' : ''}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay: i * 0.1, ease: EASE_OUT }}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {best && <p className="plans__badge">Best value</p>}
      <div className="plans__art">
        <MiniBox size={box.size} open={open} no={`$${plan.price} / mo`} city={plan.name} coords={box.count} goods={box.goods} spin={open ? -14 : -30} />
      </div>
      <h2 className="plans__name">{plan.name}</h2>
      <p className="plans__price">
        <span className="plans__amount">${plan.price}</span>{' '}
        <small className="plans__per">/ month</small>
      </p>
      <p className="plans__blurb">{plan.blurb}</p>
      <ul className="plans__list">
        {plan.includes.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <Link
        to={`/subscribe?plan=${plan.id}`}
        className={best ? 'btn btn--primary plans__cta' : 'btn plans__choose plans__cta'}
      >
        Choose {plan.name}
      </Link>
    </motion.article>
  )
}

export default function Plans() {
  usePageTitle('Plans and pricing')

  return (
    <section className="page plans">
      <PageHeader
        eyebrow="Plans and pricing"
        title="Choose how much city you want"
        lede="Every plan brings a new U.S. city to your door each month."
        note={PLANS_NOTE}
      />

      <div className="page__grid-3 page__section plans__grid">
        {PLANS.map((plan, i) => (
          <PlanCard key={plan.id} plan={plan} i={i} />
        ))}
      </div>

      <section className="page__section" aria-labelledby="plans-compare">
        <h2 className="page__h2" id="plans-compare">
          <Words text="Compare plans" />
        </h2>
        <div
          className="plans__scroll"
          role="region"
          aria-label="Plan comparison"
          tabIndex={0}
        >
          <table className="plans__table">
            <caption className="sr-only">What each plan includes</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                {PLANS.map((plan) => (
                  <th scope="col" key={plan.id}>
                    {plan.name}
                    {plan.bestValue && (
                      <span className="plans__flag"> (best value)</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {PLANS.map((plan) => (
                    <td key={plan.id}>{row.values[plan.id]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Reveal className="cta-band">
        <p className="cta-band__title">Sending it to someone else?</p>
        <p className="plans__gift-line">Every plan can be a gift. Add the recipient when you sign up.</p>
        <div className="cta-band__actions">
          <Link to="/subscribe?gift=1" className="btn btn--primary">
            Send a gift <ArrowRight />
          </Link>
          <Link to="/how-it-works" className="btn btn--ink">
            How it works
          </Link>
        </div>
      </Reveal>
    </section>
  )
}
