import { useEffect, useRef, useState, type ComponentType } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { ApiUser } from '../lib/api'
import { usePageTitle } from '../components/page/usePageTitle'
import { useAuth } from '../lib/auth'
import { IconBox, IconClose, IconFlag, IconGift, IconHome, IconMap, IconMenu, IconPassport, IconSettings, IconSidebar, IconSignOut } from '../components/Icons'
import { GoalCard, MonthCard, MysteryHeroCard, PassportCard, StreakCard, TriviaCard, XpCard } from './dashboard/cards'
import { greeting, useNow } from './dashboard/data'
import { useXp } from './dashboard/xp'
import { DashProvider, useDash } from './dashboard/ctx'
import MyBoxes from './dashboard/sections/MyBoxes'
import Passport from './dashboard/sections/Passport'
import Challenges from './dashboard/sections/Challenges'
import Settings from './dashboard/sections/Settings'
import Rewards from './dashboard/sections/Rewards'
import Explore from './dashboard/sections/Explore'
import './Dashboard.css'
import './dashboard/sections.css'

type NavItem = { id: string; label: string; Icon: ComponentType<{ className?: string }>; blurb: string }
const NAV: NavItem[] = [
  { id: 'home', label: 'Home', Icon: IconHome, blurb: '' },
  { id: 'boxes', label: 'My Boxes', Icon: IconBox, blurb: 'Every box you have opened, with its goods, stories and guide.' },
  { id: 'passport', label: 'Cities / Passport', Icon: IconPassport, blurb: 'Your stamps, levels and the cities still waiting for you.' },
  { id: 'map', label: 'Explore Map', Icon: IconMap, blurb: 'A map of each city’s finds, with the places behind them.' },
  { id: 'challenges', label: 'Challenges', Icon: IconFlag, blurb: 'Weekly missions to take your box out into the city.' },
  { id: 'rewards', label: 'Rewards', Icon: IconGift, blurb: 'Things you unlock by exploring.' },
  { id: 'settings', label: 'Settings', Icon: IconSettings, blurb: 'Your profile, plan and delivery details.' },
]

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()

export default function Dashboard() {
  usePageTitle('Dashboard')
  const { status, user } = useAuth()
  if (status === 'loading') return <div className="app"><p className="app__loading" role="status">Opening your boxes…</p></div>
  if (!user) return <Navigate to="/sign-in?next=%2Fdashboard" replace />
  if (user.status !== 'active') return <Navigate to="/subscribe" replace />
  return <DashProvider initialPlan={user.planId ?? 'explorer'}>{(reduce) => <Shell user={user} reduce={reduce} />}</DashProvider>
}

function Shell({ user, reduce }: { user: ApiUser; reduce: boolean }) {
  const { signOut } = useAuth()
  const { level } = useXp()
  const { openUpgrade } = useDash()
  const navigate = useNavigate()
  const now = useNow(60_000)
  const [section, setSection] = useState('home')
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem('marlowby:sidebar') === 'collapsed' } catch { return false }
  })
  const [drawer, setDrawer] = useState(false)
  const drawerButton = useRef<HTMLButtonElement>(null)

  // The marketing nav is hidden here, so set the page theme it would have set.
  useEffect(() => {
    document.documentElement.style.colorScheme = 'light'
    document.documentElement.classList.remove('is-dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f7eee1')
  }, [])

  useEffect(() => {
    if (!drawer) return
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); drawerButton.current?.focus() } }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [drawer])

  const name = user.fullName ?? user.username
  const first = name.split(' ')[0]
  const current = NAV.find((n) => n.id === section) ?? NAV[0]

  function toggleCollapsed() {
    setCollapsed((c) => {
      try { window.localStorage.setItem('marlowby:sidebar', c ? 'open' : 'collapsed') } catch { /* ignore */ }
      return !c
    })
  }
  function pick(id: string) {
    setSection(id)
    setDrawer(false)
  }
  async function leave() {
    if (await signOut()) navigate('/', { replace: true })
  }

  return (
    <div className={`app${collapsed ? ' is-collapsed' : ''}${drawer ? ' is-drawer-open' : ''}${reduce ? ' is-reduce-motion' : ''}`}>
      <header className="app__topbar">
        <button type="button" ref={drawerButton} className="dicon-btn" aria-label="Open menu" aria-expanded={drawer} aria-controls="app-sidebar" onClick={() => setDrawer(true)}><IconMenu className="dicon" /></button>
        <Brand />
      </header>

      <div className="app__scrim" onClick={() => setDrawer(false)} aria-hidden="true" />

      <aside id="app-sidebar" className="app__sidebar" aria-label="Dashboard">
        <div className="app__sidebar-head">
          <Brand />
          <button type="button" className="dicon-btn app__collapse" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={collapsed} onClick={toggleCollapsed}><IconSidebar className="dicon" /></button>
          <button type="button" className="dicon-btn app__drawer-close" aria-label="Close menu" onClick={() => setDrawer(false)}><IconClose className="dicon" /></button>
        </div>
        <hr className="app__rule" />
        <nav className="app__nav" aria-label="App sections">
          <ul>
            {NAV.map(({ id, label, Icon }) => (
              <li key={id}>
                <button type="button" className={`app__link${id === section ? ' is-active' : ''}`} aria-current={id === section ? 'page' : undefined} title={collapsed ? label : undefined} onClick={() => pick(id)}>
                  <Icon className="dicon" />
                  <span className="app__link-label">{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="app__sidebar-foot">
          <div className="app__user">
            <span className="app__avatar" aria-hidden="true">{initials(name)}</span>
            <div className="app__user-text">
              <strong>{name}</strong>
              <span>Level {level}</span>
            </div>
            <button type="button" className="dicon-btn app__signout" aria-label="Sign out" title="Sign out" onClick={() => void leave()}><IconSignOut className="dicon" /></button>
          </div>
          <button type="button" className="dbtn dbtn--red app__upgrade" title={collapsed ? 'Upgrade' : undefined} onClick={openUpgrade}>
            <span className="app__upgrade-icon" aria-hidden="true">↑</span>
            <span className="app__link-label">Upgrade</span>
          </button>
        </div>
      </aside>

      <div className="app__main">
        <div className="app__inner">
          <header className="app__greeting">
            <p className="app__date">{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(now)}</p>
            <h1>{section === 'home' ? `${greeting(now)}, ${first}` : current.label}</h1>
            {section === 'home' && <p className="app__lede">A mystery box is on its way, and there is plenty to find first.</p>}
          </header>

          {section === 'home' && (
            <div className="dgrid">
              <XpCard />
              <MysteryHeroCard onSeeBoxes={() => pick('boxes')} />
              <StreakCard />
              <GoalCard />
              <MonthCard />
              <TriviaCard />
              <PassportCard onOpen={() => pick('passport')} />
            </div>
          )}
          {section === 'boxes' && <MyBoxes />}
          {section === 'passport' && <Passport name={name} />}
          {section === 'map' && <Explore />}
          {section === 'challenges' && <Challenges />}
          {section === 'rewards' && <Rewards />}
          {section === 'settings' && <Settings name={name} email={user.email} onSignOut={() => void leave()} />}
        </div>
      </div>
    </div>
  )
}

function Brand() {
  return (
    <Link to="/" className="app__brand" aria-label="Marlowby home" translate="no">
      <span className="app__logo" aria-hidden="true">M</span>
      <span className="app__wordmark">marlowby</span>
    </Link>
  )
}
