import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { usePageTitle } from '../components/page/usePageTitle'
import { api, ApiError, type Dashboard as DashboardData } from '../lib/api'
import { useAuth } from '../lib/auth'
import { PLANS } from '../data/plans'
import './Dashboard.css'

const EASE = [0.2, 0, 0, 1] as const

export default function Dashboard() {
  usePageTitle('My boxes')
  const { status, user, signOut } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [code, setCode] = useState('')
  const [claimError, setClaimError] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [fresh, setFresh] = useState('')
  const reduce = useReducedMotion() ?? false

  useEffect(() => {
    if (!user || user.status !== 'active') return
    api.dashboard().then(setData).catch((e) => setLoadError(e instanceof ApiError ? e.message : 'Couldn’t load your dashboard.'))
  }, [user])

  useEffect(() => {
    if (!fresh) return
    document.querySelector('.dash__city:last-child')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  }, [fresh, reduce])

  if (status === 'loading') return <div className="dash"><p role="status" className="dash__lede">Opening your boxes…</p></div>
  if (status === 'offline') {
    return (
      <div className="dash">
        <h1 className="dash__title">No server</h1>
        <p className="dash__lede">The dashboard needs the demo server, which isn’t running here.</p>
        <Link to="/subscribe" className="dash__btn">Try the checkout</Link>
      </div>
    )
  }
  if (!user) return <Navigate to="/sign-in?next=%2Fdashboard" replace />
  if (user.status !== 'active') return <Navigate to="/subscribe" replace />

  const plan = PLANS.find((p) => p.id === user.planId)

  async function claim(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!code.trim()) return setClaimError('Enter the code from your box card.')
    setBusy(true)
    setClaimError('')
    try {
      const next = await api.claim(code)
      setData(next)
      setFresh(next.cities[next.cities.length - 1]?.name ?? '')
      setCode('')
    } catch (err) {
      setClaimError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function toggle(id: number, done: boolean) {
    // Optimistic: tick it now, put it back if the server says no.
    const before = data
    setLoadError('')
    setData((d) => d && { ...d, cities: d.cities.map((c) => ({ ...c, challenges: c.challenges.map((ch) => (ch.id === id ? { ...ch, done } : ch)) })) })
    try {
      setData(await api.setProgress(id, done))
    } catch {
      setData(before)
      setLoadError('Couldn’t save that. Try again.')
    }
  }

  const owned = data?.cities ?? []
  const left = owned.reduce((n, c) => n + c.challenges.filter((x) => !x.done).length, 0)
  const voice = !data
    ? 'Opening your boxes…'
    : owned.length === 0
      ? 'Pick your first city.'
      : left === 0
        ? 'Every challenge is done. Time for another city.'
        : `${owned[owned.length - 1].name} is open. ${left} ${left === 1 ? 'challenge' : 'challenges'} to go.`

  async function leave() {
    if (await signOut()) navigate('/', { replace: true })
    else setClaimError('Couldn’t sign out. Check the connection and try again.')
  }

  return (
    <div className="dash">
      <header className="dash__head">
        <h1 className="dash__title">Hello, {user.fullName?.split(' ')[0] ?? user.username}</h1>
        <p className="dash__lede">{voice}</p>
        <button type="button" className="dash__soft" onClick={() => void leave()}>Sign out</button>
      </header>

      <div className="dash__layout">
        <aside className="dash__side">
      <form className="dash__claim" onSubmit={claim} noValidate>
        <label htmlFor="claim-code">Claim a city</label>
        <div className="dash__claim-row">
          <input
            id="claim-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={claimError ? true : undefined}
            aria-describedby={claimError ? 'claim-error' : 'claim-hint'}
          />
          <button type="submit" className="dash__btn" disabled={busy}>{busy ? 'Checking…' : 'Unlock'}</button>
        </div>
        {claimError ? <p id="claim-error" className="dash__error" role="alert"><span aria-hidden="true">!</span> {claimError}</p> : <p id="claim-hint" className="dash__hint">Each code unlocks one city, once. {plan ? `Sample ${plan.name} plan: nothing is charged and no box ships.` : 'Nothing is charged and no box ships.'}</p>}
      </form>

      {loadError && <p className="dash__error" role="alert">{loadError}</p>}

        </aside>
        <div className="dash__main">
      {!data && !loadError && (
        <ul className="dash__skeleton" aria-hidden="true"><li /><li /><li /><li /></ul>
      )}
      {data && data.cities.length === 0 && (
        <div className="dash__empty">
          <img src="/media/turn/explorer-28.webp" alt="" width="450" height="350" />
          <div>
            <h2>Your box is open. Pick a city.</h2>
            <p>Unlock a city with the code on a box card. For the demo, use the sample code to try it.</p>
            <button type="button" className="dash__btn" onClick={() => { setCode('BOSTON-DEMO'); document.getElementById('claim-code')?.focus() }}>Use BOSTON-DEMO</button>
          </div>
        </div>
      )}
      <p className="visually-hidden" role="status">{fresh ? `${fresh} unlocked` : ''}</p>
      <LayoutGroup>
        <motion.ul className="dash__cities" layout aria-label="Your cities">
          <AnimatePresence initial={false}>
            {data?.cities.map((city) => {
              const done = city.challenges.filter((c) => c.done).length
              const pct = city.challenges.length ? (done / city.challenges.length) * 100 : 0
              return (
                <motion.li key={city.slug} layout className={city.name === fresh ? 'dash__city is-new' : 'dash__city'} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                  <div className="dash__band" style={{ backgroundImage: `url(/media/cities/${city.slug}-960.webp)` }}>
                    <div className="dash__band-text">
                      <h2>{city.name}</h2>
                      <p>{city.tagline}</p>
                    </div>
                    <p className="dash__num" aria-hidden="true"><motion.span key={done} initial={reduce ? false : { y: '35%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}>{done}</motion.span>/{city.challenges.length}</p>
                  </div>
                  <div className="dash__meter" role="progressbar" aria-label={`${city.name} challenges`} aria-valuemin={0} aria-valuemax={city.challenges.length} aria-valuenow={done} aria-valuetext={`${done} of ${city.challenges.length} done`}>
                    <motion.span initial={false} animate={{ scaleX: pct / 100 }} transition={{ duration: 0.5, ease: EASE }} />
                  </div>
                  <ul className="dash__challenges">
                    {city.challenges.map((ch) => (
                      <li key={ch.id}>
                        <label>
                          <input type="checkbox" checked={ch.done} onChange={(e) => void toggle(ch.id, e.target.checked)} />
                          <span><strong>{ch.title}</strong><small>{ch.detail}</small></span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </motion.ul>
      </LayoutGroup>

        </div>
      </div>
    </div>
  )
}
