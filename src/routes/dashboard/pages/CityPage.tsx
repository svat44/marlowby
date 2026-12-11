import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BoxConfetti } from '../../../components/MarlowbyMotion'
import { usePageTitle } from '../../../components/page/usePageTitle'
import { useCollection, explored, type CityState } from '../collection'
import { useDash } from '../ctx'
import { CodeForm } from '../CodeForm'
import { photo, photoSet, type Guide } from '../guides'
import { award, useStore, type Store } from '../store'
import { IconBack, IconLock, Modal, Ring, fmtDate } from '../ui'
import BoxTab from './city/BoxTab'
import MapTab from './city/MapTab'
import MissionsTab from './city/MissionsTab'
import QuizTab from './city/QuizTab'
import PostcardTab from './city/PostcardTab'

const TABS = [
  { id: 'box', label: 'In the box' },
  { id: 'map', label: 'Map' },
  { id: 'missions', label: 'Missions' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'postcard', label: 'Postcard' },
] as const
type TabId = (typeof TABS)[number]['id']

export type Goal = { id: string; title: string; have: number; need: number; xp: number }
export function cityGoals(city: CityState, s: Store): Goal[] {
  const g = city.guide
  return [
    { id: 'places', title: 'Visit three places', have: (s.visited[g.slug] ?? []).length, need: 3, xp: 60 },
    { id: 'finds', title: 'Try all four finds', have: (s.tried[g.slug] ?? []).length, need: g.products.length, xp: 40 },
    { id: 'quiz', title: 'Score 4 or more on the quiz', have: s.quiz[g.slug] ?? 0, need: 4, xp: 50 },
    { id: 'postcard', title: 'Write a postcard', have: s.postcards.filter((p) => p.city === g.slug).length, need: 1, xp: 25 },
    { id: 'missions', title: 'Finish every box mission', have: city.missions.filter((m) => m.done).length, need: Math.max(1, city.missions.length), xp: 80 },
  ]
}

export default function CityPage({ name }: { name: string }) {
  const { slug } = useParams()
  const { city } = useCollection()
  const state = city(slug)
  usePageTitle(state ? state.guide.name : 'City not found')
  if (!state) {
    return (
      <div className="dpage">
        <header className="phead">
          <div className="phead__text">
            <h1 className="phead__title" tabIndex={-1} data-page-heading>No city by that name</h1>
            <p className="phead__lede">It may not be one of the six sample cities yet.</p>
          </div>
        </header>
        <Link className="btn btn--forest" to="/dashboard/cities">See all cities</Link>
      </div>
    )
  }
  return state.owned ? <Explorer city={state} name={name} /> : <Sealed city={state} />
}

function Hero({ g, sealed, children }: { g: Guide; sealed?: boolean; children?: React.ReactNode }) {
  return (
    <header className={`chero${sealed ? ' chero--sealed' : ''}`} style={{ ['--city' as string]: g.box.accent }}>
      <img className="chero__bg" src={photo(g.slug, 1600)} srcSet={photoSet(g.slug)} sizes="100vw" alt="" />
      <div className="chero__inner">
        <Link to="/dashboard/cities" className="crumb"><IconBack className="dicon" />All cities</Link>
        <h1 className="chero__title" tabIndex={-1} data-page-heading>{g.name}</h1>
        {children}
      </div>
      <p className="chero__credit">
        Photo: <a href={g.box.photo.source} target="_blank" rel="noreferrer">{g.box.photo.author}</a> · <a href={g.box.photo.license.url} target="_blank" rel="noreferrer">{g.box.photo.license.name}</a>
      </p>
    </header>
  )
}

function Sealed({ city }: { city: CityState }) {
  const g = city.guide
  const navigate = useNavigate()
  return (
    <div className="dpage dpage--city">
      <Hero g={g} sealed>
        <p className="chero__meta">{g.state} · {g.box.coords}</p>
        <p className="chero__line"><IconLock className="dicon" /> Sealed until you enter this box’s code.</p>
      </Hero>
      <div className="sealed">
        <section className="dcard sealed__form" aria-labelledby="unlock-title">
          <h2 id="unlock-title" className="dcard__title">Open {g.name}</h2>
          <p className="dcard__text">Lift the lid and find the city card. The code on it opens this guide on your account.</p>
          <CodeForm expect={g} onOpened={({ city: opened, xp }) => navigate(`/dashboard/cities/${opened.guide.slug}`, { replace: opened.guide.slug === g.slug, state: { opened: true, xp } })} />
        </section>
        <section className="sealed__teaser" aria-labelledby="inside-title">
          <h2 id="inside-title" className="dcard__title">Waiting inside</h2>
          <ul className="teaser">
            <li><b>{g.products.length}</b> finds from the box, with their stories</li>
            <li><b>{g.spots.length}</b> places on a map, morning to night</li>
            <li><b>{city.missions.length || 4}</b> missions to try with your box</li>
            <li><b>{g.quiz.length}</b> quiz questions and a postcard to write</li>
          </ul>
          <ul className="teaser__items" aria-hidden="true">
            {g.products.map((p) => <li key={p.id}><img src={p.image} alt="" loading="lazy" /></li>)}
          </ul>
        </section>
      </div>
    </div>
  )
}

function Explorer({ city, name }: { city: CityState; name: string }) {
  const g = city.guide
  const s = useStore()
  const { toast } = useDash()
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'box') as TabId
  const [reveal, setReveal] = useState<{ xp: number } | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const pct = explored(city, s)

  // Opening is a one-off moment: show it, then clear the router state so a reload doesn't replay it.
  useEffect(() => {
    const st = location.state as { opened?: boolean; xp?: number } | null
    if (!st?.opened) return
    setReveal({ xp: st.xp ?? 0 })
    navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location, navigate])

  // Goals pay out once, whichever tab finished them.
  useEffect(() => {
    for (const goal of cityGoals(city, s)) {
      if (goal.have < goal.need) continue
      const got = award(goal.xp, `${g.name}: ${goal.title.toLowerCase()}`, `goal:${g.slug}:${goal.id}`)
      if (got) toast(`Goal done: ${goal.title.toLowerCase()}. +${got} XP`)
    }
  }, [city, s, g, toast])

  const go = (id: TabId, extra: Record<string, string> = {}) => {
    setParams((p) => {
      const next = new URLSearchParams()
      if (id !== 'box') next.set('tab', id)
      for (const [k, v] of Object.entries(extra)) next.set(k, v)
      if (id === 'map' && !extra.spot && p.get('spot')) next.set('spot', p.get('spot') as string)
      return next
    }, { replace: true, preventScrollReset: true })
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : dir ? (i + dir + TABS.length) % TABS.length : -1
    if (to < 0) return
    e.preventDefault()
    go(TABS[to].id)
    tabRefs.current[to]?.focus()
  }

  return (
    <div className="dpage dpage--city">
      <Hero g={g}>
        <p className="chero__meta">{g.state} · {g.box.coords}{city.openedAt ? ` · opened ${fmtDate(city.openedAt)}` : ''}</p>
        <p className="chero__line">{g.box.line}</p>
      </Hero>
      <div className="chero__progress" aria-label={`${Math.round(pct * 100)}% of ${g.name} explored`}>
        <Ring value={pct} size={72} stroke={7} />
        <span aria-hidden="true"><b>{Math.round(pct * 100)}%</b> explored</span>
      </div>

      <div className="ctabs" role="tablist" aria-label={`${g.name} guide`}>
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => { tabRefs.current[i] = el }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className="ctabs__tab"
            onClick={() => go(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
          >{t.label}</button>
        ))}
      </div>

      <div className="cpanel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
        {tab === 'box' && <BoxTab city={city} onShowSpot={(id) => go('map', { spot: id })} />}
        {tab === 'map' && <MapTab city={city} />}
        {tab === 'missions' && <MissionsTab city={city} goals={cityGoals(city, s)} onGo={(id) => go(id as TabId)} />}
        {tab === 'quiz' && <QuizTab city={city} onMap={() => go('map')} />}
        {tab === 'postcard' && <PostcardTab city={city} name={name} />}
      </div>

      {reveal && <Reveal g={g} xp={reveal.xp} onClose={() => setReveal(null)} />}
    </div>
  )
}

function Reveal({ g, xp, onClose }: { g: Guide; xp: number; onClose: () => void }) {
  return (
    <Modal onClose={onClose} title={`${g.name} is open`} className="reveal" dark>
      <BoxConfetti/><div className="reveal__stage" aria-hidden="true">
        <div className="reveal__box">
          <span className="reveal__base" />
          <img className="reveal__photo" src={photo(g.slug, 480)} alt="" />
          <span className="reveal__lid"><span>marlowby</span></span>
        </div>
        <div className="reveal__stamp" style={{ ['--city' as string]: g.box.accent }}>
          <b>{g.name}</b>
          <small>Opened {fmtDate(Date.now())}</small>
        </div>
      </div>
      {xp > 0 && <p className="reveal__xp"><span className="marlowby-number">+{xp} XP</span></p>}
      <p className="reveal__text">{g.intro}</p>
      <button type="button" className="btn btn--mustard reveal__go" data-autofocus onClick={onClose}>Start exploring</button>
    </Modal>
  )
}
