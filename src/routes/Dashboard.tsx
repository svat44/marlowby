import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import type { ApiUser } from '../lib/api'
import { useAuth } from '../lib/auth'
import { IconBox, IconGift, IconHome, IconPassport, IconSettings, IconSidebar, IconSignOut } from '../components/Icons'
import { DashProvider, useDash } from './dashboard/ctx'
import { CollectionProvider, useCollection } from './dashboard/collection'
import { levelTitle, markToday, selectAccount, useXp } from './dashboard/store'
import { Bar, IconGamepad, IconKey, IconRefresh } from './dashboard/ui'
import HomePage from './dashboard/pages/Home'
import CitiesPage from './dashboard/pages/Cities'
import CityPage from './dashboard/pages/CityPage'
import PassportPage from './dashboard/pages/Passport'
import PlayPage from './dashboard/pages/Play'
import RewardsPage from './dashboard/pages/Rewards'
import SettingsPage from './dashboard/pages/Settings'
import './dashboard/app.css'

type NavItem = { to: string; label: string; short?: string; Icon: ComponentType<{ className?: string }>; end?: boolean; tab?: boolean }
const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Home', Icon: IconHome, end: true, tab: true },
  { to: '/dashboard/cities', label: 'Cities', Icon: IconBox, tab: true },
  { to: '/dashboard/play', label: 'Play', Icon: IconGamepad, tab: true },
  { to: '/dashboard/passport', label: 'Passport', Icon: IconPassport, tab: true },
  { to: '/dashboard/rewards', label: 'Rewards', Icon: IconGift, tab: true },
  { to: '/dashboard/settings', label: 'Settings', Icon: IconSettings },
]

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'M'

export default function Dashboard() {
  const { status, user } = useAuth()
  const location = useLocation()
  useDashTheme()
  if (status === 'loading') return <div className="app app--wait"><p className="app__wait" role="status">Opening your boxes…</p></div>
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (user.status !== 'active') return <Navigate to="/subscribe" replace />
  return <Account user={user} />
}

function Account({ user }: { user: ApiUser }) {
  selectAccount(user.id === 0 ? `demo:${user.email}` : String(user.id))
  return (
    <CollectionProvider user={user}>
      <DashProvider initialPlan={user.planId ?? 'explorer'}>{(reduce) => <Shell user={user} reduce={reduce} />}</DashProvider>
    </CollectionProvider>
  )
}

/** The dashboard always wears the Kraft and forest theme: paper ground, forest and mustard accents. */
function useDashTheme() {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.add('theme-kraft', 'dash-theme')
    root.classList.remove('is-dark')
    root.style.colorScheme = 'light'
    const meta = document.querySelector('meta[name="theme-color"]')
    const before = meta?.getAttribute('content')
    meta?.setAttribute('content', '#f3ead8')
    return () => {
      root.classList.remove('theme-kraft', 'dash-theme')
      if (before) meta?.setAttribute('content', before)
    }
  }, [])
}

function Shell({ user, reduce }: { user: ApiUser; reduce: boolean }) {
  const { signOut } = useAuth()
  const { level, into, next } = useXp()
  const { openCode, toast } = useDash()
  const coll = useCollection()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem('marlowby:sidebar') === 'collapsed' } catch { return false }
  })
  const first = useRef(true)

  useEffect(() => { markToday() }, [])
  // The in-app "Reduce motion" switch also has to reach dialogs, which render outside .app.
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dash-reduced', reduce)
    return () => root.classList.remove('dash-reduced')
  }, [reduce])

  // A new page: back to the top, and move focus to its heading so screen readers hear where they are.
  useEffect(() => {
    if (first.current) { first.current = false; return }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    document.querySelector<HTMLElement>('[data-page-heading]')?.focus({ preventScroll: true })
  }, [pathname])

  const name = user.fullName ?? user.username
  function toggleCollapsed() {
    setCollapsed((c) => {
      try { window.localStorage.setItem('marlowby:sidebar', c ? 'open' : 'collapsed') } catch { /* ignore */ }
      return !c
    })
  }
  async function leave() {
    if (await signOut()) navigate('/', { replace: true })
    else toast('Could not reach the server to sign out. Try again.')
  }

  return (
    <div className={`app${collapsed ? ' is-collapsed' : ''}`}>
      <aside className="side" aria-label="Dashboard">
        <div className="side__head">
          <Brand />
          <button type="button" className="iconbtn side__collapse" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={collapsed} onClick={toggleCollapsed}><IconSidebar className="dicon" /></button>
        </div>
        <nav className="side__nav" aria-label="Sections">
          <ul>
            {NAV.map(({ to, label, Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className="side__link" title={collapsed ? label : undefined}>
                  <Icon className="dicon" />
                  <span className="side__label">{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <button type="button" className="btn btn--mustard side__code" onClick={openCode} title={collapsed ? 'Enter a box code' : undefined}>
          <IconKey className="dicon" />
          <span className="side__label">Enter a box code</span>
        </button>
        <div className="side__foot">
          <Link to="/dashboard/rewards" className="side__user">
            <span className="avatar" aria-hidden="true">{initials(name)}</span>
            <span className="side__who">
              <strong>{name}</strong>
              <span>Level {level} · {levelTitle(level)}</span>
              <Bar value={into / next} label={`${into} of ${next} XP to level ${level + 1}`} />
            </span>
          </Link>
          <button type="button" className="iconbtn side__signout" aria-label="Sign out" title="Sign out" onClick={() => void leave()}><IconSignOut className="dicon" /></button>
        </div>
      </aside>

      <header className="topbar">
        <Brand />
        <div className="topbar__end">
          <button type="button" className="btn btn--mustard btn--sm" onClick={openCode}><IconKey className="dicon" />Code</button>
          <NavLink to="/dashboard/settings" className="avatar avatar--link" aria-label="Settings">{initials(name)}</NavLink>
        </div>
      </header>

      <div className="app__main">
        {coll.status === 'loading' ? (
          <p className="app__wait" role="status">Opening your boxes…</p>
        ) : coll.status === 'error' ? (
          <div className="dcard app__error" role="alert">
            <h1 className="phead__title">Your cities didn’t load</h1>
            <p>{coll.error}</p>
            <button type="button" className="btn btn--forest" onClick={coll.retry}><IconRefresh className="dicon" />Try again</button>
          </div>
        ) : (
          <Routes>
            <Route index element={<HomePage name={name} />} />
            <Route path="cities" element={<CitiesPage />} />
            <Route path="cities/:slug" element={<CityPage name={name} />} />
            <Route path="passport" element={<PassportPage name={name} />} />
            <Route path="play" element={<PlayPage />} />
            <Route path="rewards" element={<RewardsPage />} />
            <Route path="settings" element={<SettingsPage name={name} email={user.email} onSignOut={() => void leave()} />} />
            <Route path="*" element={<Missing />} />
          </Routes>
        )}
      </div>

      <nav className="tabbar" aria-label="Sections">
        <ul>
          {NAV.filter((n) => n.tab).map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink to={to} end={end} className="tabbar__link">
                <Icon className="dicon" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Marlowby home" translate="no">
      <span className="brand__mark" aria-hidden="true">m</span>
      <span className="brand__word">marlowby</span>
    </Link>
  )
}

function Missing() {
  return (
    <div className="dpage">
      <header className="phead">
        <div className="phead__text">
          <h1 className="phead__title" tabIndex={-1} data-page-heading>Nothing here</h1>
          <p className="phead__lede">That page isn’t part of the dashboard.</p>
        </div>
      </header>
      <Link className="btn btn--forest" to="/dashboard">Back to Home</Link>
    </div>
  )
}
