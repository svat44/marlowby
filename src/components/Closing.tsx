import { Link } from 'react-router-dom'
import { BoxRender } from './page/BoxRender'
import { ArrowRight } from './Icons'
import './Closing.css'

export default function Closing() {
  return (
    <section className="closing" aria-labelledby="closing-title">
      <h2 id="closing-title" className="closing__title">
        Start with next month’s city
      </h2>
      {/* the official BPA slogan, verbatim, signs off the homepage */}
      <p className="closing__slogan">Marlowby: Explore Your City, One Box at a Time.</p>
      <div className="closing__box" aria-hidden="true">
        {/* the shut box turns to follow the cursor */}
        <BoxRender size="clamp(260px, 34vw, 480px)" follow />
      </div>
      <div className="closing__actions">
        <Link to="/subscribe" className="btn btn--primary closing__cta">
          Subscribe <ArrowRight />
        </Link>
        <Link to="/plans" className="btn btn--ghost">
          Compare plans
        </Link>
      </div>
    </section>
  )
}
