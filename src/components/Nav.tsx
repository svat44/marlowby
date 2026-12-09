import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import './Nav.css'

export default function Nav() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const paper = pathname === '/' || pathname === '/cities'
  useEffect(() => {
    document.documentElement.style.colorScheme = paper ? 'light' : 'dark'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper ? '#f7eee1' : '#12100e')
  }, [paper])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])
  return <header className={`editorial-nav ${paper ? 'editorial-nav--paper' : 'editorial-nav--dark'} ${open ? 'is-open' : ''}`}>
    <Link to="/" className="editorial-nav__brand" aria-label="Marlowby home" translate="no">marlowby</Link>
    <nav className="editorial-nav__links" aria-label="Primary" id="editorial-menu">
      {pathname === '/' ? <a href="#inside-the-box" onClick={() => setOpen(false)}>The experience</a> : <NavLink to="/experience">The experience</NavLink>}
      <NavLink to="/cities">Cities</NavLink>
      <NavLink to="/plans" className="editorial-nav__plans">Plans</NavLink>
    </nav>
    <button className="editorial-nav__menu" type="button" ref={trigger} aria-expanded={open} aria-controls="editorial-menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <Link to="/subscribe" className="editorial-nav__start" aria-label="Start exploring"><span className="editorial-nav__start-label">Start exploring</span><span aria-hidden="true">↗</span></Link>
  </header>
}
