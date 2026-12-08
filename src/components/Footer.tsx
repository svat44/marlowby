import { Link } from 'react-router-dom'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__row">
        <p className="footer__line">Marlowby: Explore Your City, One Box at a Time</p>
        <nav aria-label="Footer">
          <ul className="footer__links">
            <li><Link to="/how-it-works">How it works</Link></li>
            <li><Link to="/plans">Plans</Link></li>
            <li><Link to="/cities">Cities</Link></li>
            <li><Link to="/boxes">Sample boxes</Link></li>
            <li><Link to="/experience">Try the Unboxing</Link></li>
            <li><Link to="/partners">Partners</Link></li>
            <li><Link to="/about">About</Link></li>
            <li><Link to="/subscribe">Subscribe</Link></li>
            <li><Link to="/credits">Credits</Link></li>
          </ul>
        </nav>
      </div>
      <p className="footer__mark" aria-hidden="true">Marlowby</p>
      <p className="small-label footer__fine">© {new Date().getFullYear()} Marlowby</p>
    </footer>
  )
}
