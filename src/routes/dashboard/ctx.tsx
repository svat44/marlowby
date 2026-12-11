import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { PLANS, PLANS_NOTE, type Plan } from '../../data/plans'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { IconCheck } from '../../components/Icons'
import { Modal } from './ui'
import { CodeForm } from './CodeForm'

type PlanId = Plan['id']
type Ctx = {
  toast: (message: string) => void
  plan: PlanId
  openUpgrade: () => void
  openCode: () => void
  reduceMotion: boolean
  setReduceMotion: (v: boolean) => void
}
const DashCtx = createContext<Ctx | null>(null)
export function useDash() {
  const c = useContext(DashCtx)
  if (!c) throw new Error('useDash must be used inside <DashProvider>')
  return c
}

const MOTION_KEY = 'marlowby:reduce-motion'
const readMotion = () => {
  try {
    return window.localStorage.getItem(MOTION_KEY) === 'on'
  } catch {
    return false
  }
}

/** Shared dashboard state: toasts, the demo plan, the code dialog and the upgrade dialog. */
export function DashProvider({ initialPlan, children }: { initialPlan: PlanId; children: (reduceMotion: boolean) => ReactNode }) {
  const navigate = useNavigate()
  const systemReduced = useReducedMotion()
  const [plan, setPlan] = useState<PlanId>(initialPlan)
  const [upgrade, setUpgrade] = useState(false)
  const [code, setCode] = useState(false)
  const [message, setMessage] = useState('')
  const [reduceMotion, setReduce] = useState(readMotion)
  const timer = useRef<number>()
  const toast = useCallback((m: string) => {
    setMessage('')
    window.clearTimeout(timer.current)
    // set again on the next tick so the same message twice is announced twice
    timer.current = window.setTimeout(() => {
      setMessage(m)
      timer.current = window.setTimeout(() => setMessage(''), 3800)
    }, 30)
  }, [])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const setReduceMotion = useCallback((v: boolean) => {
    setReduce(v)
    try {
      window.localStorage.setItem(MOTION_KEY, v ? 'on' : 'off')
    } catch {
      /* ignore */
    }
  }, [])
  const openUpgrade = useCallback(() => setUpgrade(true), [])
  const openCode = useCallback(() => setCode(true), [])
  const value = useMemo(() => ({ toast, plan, openUpgrade, openCode, reduceMotion, setReduceMotion }), [toast, plan, openUpgrade, openCode, reduceMotion, setReduceMotion])

  return (
    <DashCtx.Provider value={value}>
      {children(reduceMotion)}
      {code && (
        <Modal onClose={() => setCode(false)} title="Enter a box code" className="dcode">
          <p className="dmodal__lede">The code is printed on the city card under the lid. It opens that city here, with its map, missions and quiz.</p>
          <CodeForm
            autoFocus
            onOpened={({ city, xp }) => {
              setCode(false)
              navigate(`/dashboard/cities/${city.guide.slug}`, { state: { opened: true, xp } })
            }}
          />
        </Modal>
      )}
      {upgrade && (
        <Modal onClose={() => setUpgrade(false)} title="Choose a plan" wide className="dupgrade">
          <p className="dmodal__lede">{PLANS_NOTE} This is a demo: picking a plan changes nothing real and no payment is taken.</p>
          <ul className="dupgrade__grid">
            {PLANS.map((p) => {
              const current = p.id === plan
              return (
                <li key={p.id} className={`dplan${p.bestValue ? ' is-best' : ''}${current ? ' is-current' : ''}`}>
                  {p.bestValue && <span className="dplan__badge">Best value</span>}
                  <h3>{p.name}</h3>
                  <p className="dplan__price"><strong>${p.price}</strong><span>/mo · sample price</span></p>
                  <p className="dplan__blurb">{p.blurb}</p>
                  <ul className="dplan__list">{p.includes.map((i) => <li key={i}><IconCheck className="dicon" />{i}</li>)}</ul>
                  <button
                    type="button"
                    className={`btn ${p.bestValue ? 'btn--forest' : 'btn--ghost'}`}
                    disabled={current}
                    onClick={() => { setPlan(p.id); setUpgrade(false); toast(`Demo plan set to ${p.name}. Nothing was charged.`) }}
                  >{current ? 'Current plan' : `Select ${p.name}`}</button>
                </li>
              )
            })}
          </ul>
        </Modal>
      )}
      <div className="dtoast-root" role="status" aria-live="polite"><AnimatePresence initial={false}>{message && <motion.p key={message} className="dtoast" style={{animation:'none'}} initial={{opacity:0,transform:systemReduced||reduceMotion?'none':'translateY(12px)'}} animate={{opacity:1,transform:'translateY(0)'}} exit={{opacity:0,transform:systemReduced||reduceMotion?'none':'translateY(12px)'}} transition={{duration:systemReduced||reduceMotion?0:.25,ease:[.16,1,.3,1]}}><IconCheck className="dicon" />{message}</motion.p>}</AnimatePresence></div>
    </DashCtx.Provider>
  )
}
