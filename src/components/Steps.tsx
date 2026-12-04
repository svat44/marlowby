import { Link } from 'react-router-dom'
import { ArrowRight } from './Icons'
import './Steps.css'

const STEPS = [
  { title: 'Pick a plan', body: 'Choose the plan that fits how you like to explore.' },
  { title: 'We pick the city', body: 'Each month is a different U.S. city, filled by its own small businesses.' },
  { title: 'Open the city', body: 'Unpack things made in that city, with a card about each person who made them.' },
]

export default function Steps() {
  return (
    <section id="how" className="steps" aria-labelledby="how-title">
      <div className="steps__head">
        <h2 id="how-title" className="steps__title">
          How it works
        </h2>
        <Link to="/boxes" className="btn steps__archive">
          View previous city boxes <ArrowRight />
        </Link>
      </div>
      <ol className="steps__list">
        {STEPS.map((s, i) => (
          <li key={s.title} className="steps__item">
            <span className="steps__num" aria-hidden="true">{i + 1}</span>
            <h3 className="steps__name">{s.title}</h3>
            <p className="steps__body">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
