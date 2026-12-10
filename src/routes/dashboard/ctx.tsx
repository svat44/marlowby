import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { PLANS, PLANS_NOTE, type Plan } from '../../data/plans'
import { IconCheck } from '../../components/Icons'
import { Modal } from './ui'

type PlanId = Plan['id']
type Ctx = {
  toast: (message: string) => void
  plan: PlanId
  openUpgrade: () => void
  reduceMotion: boolean
  setReduceMotion: (v: boolean) => void
}
const DashCtx = createContext<Ctx | null>(null)
export function useDash() {
  const c = useContext(DashCtx)
  if (!c) throw new Error('useDash must be used inside <DashProvider>')
  return c
}

/** Shared dashboard state: toasts, the demo plan and the upgrade modal. Nothing here is saved to a server. */
export function DashProvider({ initialPlan, children }: { initialPlan: PlanId; children: (reduceMotion: boolean) => ReactNode }) {
  const [plan, setPlan] = useState<PlanId>(initialPlan)
  const [upgrade, setUpgrade] = useState(false)
  const [message, setMessage] = useState('')
  const [reduceMotion, setReduceMotion] = useState(false)
  const timer = useRef<number>()
  const toast = useCallback((m: string) => {
    setMessage('')
    window.clearTimeout(timer.current)
    // re-set on the next tick so repeated identical messages are announced again
    timer.current = window.setTimeout(() => {
      setMessage(m)
      timer.current = window.setTimeout(() => setMessage(''), 3600)
    }, 30)
  }, [])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const openUpgrade = useCallback(() => setUpgrade(true), [])
  const value = useMemo(() => ({ toast, plan, openUpgrade, reduceMotion, setReduceMotion }), [toast, plan, openUpgrade, reduceMotion])

  return (
    <DashCtx.Provider value={value}>
      {children(reduceMotion)}
      {upgrade && (
        <Modal onClose={() => setUpgrade(false)} title="Choose a plan" wide className="dupgrade">
          <p className="dupgrade__note">{PLANS_NOTE} This is a demo: picking a plan changes nothing real and no payment is taken.</p>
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
                    className={`dbtn ${p.bestValue ? 'dbtn--red' : 'dbtn--ink'}`}
                    disabled={current}
                    onClick={() => { setPlan(p.id); setUpgrade(false); toast(`Demo plan set to ${p.name}. Nothing was charged.`) }}
                  >{current ? 'Current plan' : `Select ${p.name}`}</button>
                </li>
              )
            })}
          </ul>
        </Modal>
      )}
      <div className="dtoast-root" role="status" aria-live="polite">{message && <p className="dtoast"><IconCheck className="dicon" />{message}</p>}</div>
    </DashCtx.Provider>
  )
}
