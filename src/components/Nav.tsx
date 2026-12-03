import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import './Nav.css'

const LINKS = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/plans', label: 'Plans' },
  { to: '/cities', label: 'Cities' },
  { to: '/partners', label: 'Partners' },
  { to: '/about', label: 'About' },
]

export default function Nav() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > window.innerHeight * 0.85)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  // the phone menu closes on every page change
  useEffect(() => setOpen(false), [pathname])

  // Escape closes the menu and hands focus back to its button
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      menuButton.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const home = pathname === '/'

  return (
    <header className={`nav${solid || !home || open ? ' nav--solid' : ''}${open ? ' nav--open' : ''}`}>
      <Link to="/" className="nav__mark" aria-label="Marlowby home">
        Marlowby
      </Link>
      <nav aria-label="Primary" id="nav-menu" className="nav__menu">
        <ul className="nav__links">
          {LINKS.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to}>{l.label}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <button
        ref={menuButton}
        type="button"
        className="nav__toggle"
        aria-expanded={open}
        aria-controls="nav-menu"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <Link to="/subscribe" className="btn btn--primary nav__cta">
        Subscribe
      </Link>
    </header>
  )
}
