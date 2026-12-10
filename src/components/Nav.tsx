import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import './Nav.css'

export default function Nav() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { status, user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  const paper = ['/', '/cities', '/plans', '/subscribe', '/sign-in', '/dashboard', '/how-it-works', '/about'].includes(pathname)
  useEffect(() => {
    document.documentElement.style.colorScheme = paper ? 'light' : 'dark'
    document.documentElement.classList.toggle('is-dark', !paper)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper ? '#f7eee1' : '#12100e')
  }, [paper])
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }
    // a tap or a Tab that leaves the header closes the menu, so it never sits open over the page
    const leave = (event: Event) => { if (!header.current?.contains(event.target as Node)) setOpen(false) }
    window.addEventListener('keydown', close)
    document.addEventListener('pointerdown', leave)
    document.addEventListener('focusin', leave)
    return () => {
      window.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', leave)
      document.removeEventListener('focusin', leave)
    }
  }, [open])
  return <header ref={header} className={`editorial-nav ${paper ? 'editorial-nav--paper' : 'editorial-nav--dark'} ${open ? 'is-open' : ''}`}>
    <Link to="/" className="editorial-nav__brand" aria-label="Marlowby home" translate="no">marlowby</Link>
    <button className="editorial-nav__menu" type="button" ref={trigger} aria-expanded={open} aria-controls="editorial-menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav className="editorial-nav__links" aria-label="Primary" id="editorial-menu" onClick={() => setOpen(false)}>
      {pathname === '/' ? <a href="#inside-the-box">The experience</a> : <NavLink to="/experience">The experience</NavLink>}
      <NavLink to="/cities">Cities</NavLink>
      <NavLink to="/plans" className="editorial-nav__plans">Plans</NavLink>
      {status !== 'loading' && user && <button type="button" className="editorial-nav__out" onClick={() => void signOut().then((ok) => { if (ok) navigate('/', { replace: true }) })}>Sign out</button>}
      {status !== 'loading' && (user?.status === 'active' ? <NavLink to="/dashboard">My boxes</NavLink> : <NavLink to="/sign-in">{user ? 'Account' : 'Sign in'}</NavLink>)}
    </nav>
    <Link to={user?.status === 'active' ? '/dashboard' : '/sign-in'} className="editorial-nav__start" aria-label="Start exploring"><span className="editorial-nav__start-label">Start exploring</span><span aria-hidden="true">↗</span></Link>
  </header>
}
