import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { PackingList } from '../components/page/PackingList'
import { ArrowRight } from '../components/Icons'
import { usePageTitle } from '../components/page/usePageTitle'
import { RuleList } from '../components/page/motion'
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

/** Each plan is a shipping label, the thing that will really be stuck on its box. */
function PlanLabel({ plan }: { plan: Plan }) {
  const best = Boolean(plan.bestValue)
  return (
    <article className={`label plans__label plans__label--${plan.id}`} aria-labelledby={`plan-${plan.id}`}>
      <div className="label__top">
        <p className="label__brand" aria-hidden="true">
          Marlowby
        </p>
        {best && <p className="label__stamp">Best value</p>}
        <p className="label__postage">
          <span className="label__amount">${plan.price}</span>
          <span className="label__per">a month</span>
        </p>
      </div>
      <dl className="label__address">
        <div>
          <dt>From</dt>
          <dd>One U.S. city a month</dd>
        </div>
        <div>
          <dt>Ship to</dt>
          <dd>You, or someone you pick</dd>
        </div>
      </dl>
      <h2 className="label__name" id={`plan-${plan.id}`}>
        {plan.name}
      </h2>
      <p className="label__blurb">{plan.blurb}</p>
      {plan.why && <p className="label__why">{plan.why}</p>}
      <PackingList className="packing--on-paper label__list" items={plan.includes} />
      <div className="label__foot">
        <Link
          to={`/subscribe?plan=${plan.id}`}
          className={best ? 'btn btn--primary label__cta' : 'btn label__choose label__cta'}
        >
          Choose {plan.name}
        </Link>
        <p className="label__demo">Sample price, billed monthly. Sign-up is a demo: no payment is taken.</p>
      </div>
    </article>
  )
}

/** What a subscriber would need to know that the team hasn't settled yet. Said plainly, not papered over. */
const OPEN_QUESTIONS = [
  { title: 'When boxes ship', body: 'The day of the month each box leaves, and how long delivery takes.' },
  { title: 'Pausing and cancelling', body: 'How to skip a month, pause, or cancel, and by when.' },
  { title: 'Food and allergens', body: 'How food in a box is labelled, and what happens when an item can’t be included.' },
  { title: 'Returns and damaged boxes', body: 'What we do if a box arrives damaged or something is missing.' },
  { title: 'Getting in touch', body: 'A support email and reply times, published before launch.' },
]

export default function Plans() {
  usePageTitle('Plans and pricing')

  return (
    <section className="page plans">
      <PageHeader
        title="Choose how much city you want"
        lede="Every plan brings a new U.S. city to your door each month."
        note={PLANS_NOTE}
      />

      <div className="page__section plans__grid">
        {PLANS.map((plan) => (
          <PlanLabel key={plan.id} plan={plan} />
        ))}
      </div>

      <section className="page__section" aria-labelledby="plans-compare">
        <h2 className="page__h2" id="plans-compare">
          Compare plans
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

      <section className="page__section" aria-labelledby="plans-open">
        <h2 className="page__h2" id="plans-open">
          Still being decided
        </h2>
        <p className="page__note">Marlowby hasn’t launched yet. These answers come before the first box ships.</p>
        <RuleList items={OPEN_QUESTIONS} />
      </section>

      <div className="cta-band">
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
      </div>
    </section>
  )
}
