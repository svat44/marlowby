import { Link } from 'react-router-dom'
import { BoxRender } from './page/BoxRender'
import { ArrowRight } from './Icons'
import './Closing.css'

export default function Closing() {
  return (
    <section className="closing" aria-labelledby="closing-title">
      <h2 id="closing-title" className="closing__title">
        Explore Your City,
        <span className="closing__serif"> One Box at a Time.</span>
      </h2>
      <div className="closing__box" aria-hidden="true">
        {/* the shut box turns to follow the cursor */}
        <BoxRender size="clamp(260px, 34vw, 480px)" follow />
      </div>
      <div className="closing__actions">
        <Link to="/subscribe" className="btn btn--primary closing__cta">
          Subscribe <ArrowRight />
        </Link>
        <a href="#how" className="btn btn--ghost">
          How it works
        </a>
      </div>
    </section>
  )
}
