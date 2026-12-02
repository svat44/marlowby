import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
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

function PlanCard({ plan }: { plan: Plan }) {
  const best = Boolean(plan.bestValue)
  return (
    <article className={`card plans__card${best ? ' plans__card--best' : ''}`}>
      {best && <p className="plans__badge">Best value</p>}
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
    </article>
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
        {PLANS.map((plan) => (
          <PlanCard key={plan.id} plan={plan} />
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

      <section className="page__section" aria-labelledby="plans-gifting">
        <h2 className="page__h2" id="plans-gifting">
          Gifting
        </h2>
        <div className="card card--dark plans__gift">
          <p>Every plan can be sent as a gift. Add the recipient’s details when you sign up.</p>
          <Link to="/subscribe?gift=1" className="btn btn--ghost">
            Send a gift
          </Link>
        </div>
      </section>

      <div className="page__actions">
        <Link to="/how-it-works" className="btn btn--ghost">
          How it works
        </Link>
      </div>
    </section>
  )
}
