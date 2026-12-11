import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { usePageTitle } from '../../../components/page/usePageTitle'
import { PLANS } from '../../../data/plans'
import { IconSignOut } from '../../../components/Icons'
import { PREF_CITIES } from '../data'
import { useDash } from '../ctx'
import { useCollection } from '../collection'
import { setSound, soundOn, update } from '../store'
import { Modal, PageHead, Toggle } from '../ui'

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return <div className="field"><label htmlFor={id}>{label}</label>{children(id)}</div>
}

type Pref = 'love' | 'avoid' | null

export default function SettingsPage({ name: initialName, email: initialEmail, onSignOut }: { name: string; email: string; onSignOut: () => void }) {
  usePageTitle('Settings')
  const { toast, plan, openUpgrade, reduceMotion, setReduceMotion } = useDash()
  const { mode } = useCollection()
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [emailUpdates, setEmailUpdates] = useState(true)
  const [sound, setSoundState] = useState(soundOn)
  const [prefs, setPrefs] = useState<Record<string, Pref>>({})
  const [addr, setAddr] = useState({ line1: '', line2: '', city: '', state: '', zip: '' })
  const [confirmReset, setConfirmReset] = useState(false)
  const current = PLANS.find((p) => p.id === plan)

  const setPref = (city: string, kind: 'love' | 'avoid') => setPrefs((p) => ({ ...p, [city]: p[city] === kind ? null : kind }))
  const save = (e: FormEvent) => { e.preventDefault(); toast('Saved for this demo. Nothing is stored on a server.') }

  function resetProgress() {
    update((d) => {
      d.xp = 0
      d.log = []
      d.paid = {}
      d.tried = {}
      d.visited = {}
      d.want = {}
      d.quiz = {}
      d.postcards = []
      d.daily = null
      d.best = {}
      d.played = {}
      if (mode === 'local') {
        d.owned = {}
        d.missions = {}
      }
    })
    setConfirmReset(false)
    toast('Progress on this device was reset.')
  }

  return (
    <div className="dpage">
      <PageHead title="Settings">Your profile, preferences and plan. This is a demo: profile and address changes aren’t sent anywhere.</PageHead>
      <form className="settings" onSubmit={save}>
        <section className="dcard set-profile" aria-labelledby="set-profile">
          <div className="avatar avatar--xl" aria-hidden="true">{name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'M'}</div>
          <div className="set-profile__fields">
            <h2 className="dcard__title" id="set-profile">Profile</h2>
            <div className="set-row">
              <Field label="Name">{(id) => <input id={id} className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}</Field>
              <Field label="Email">{(id) => <input id={id} className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />}</Field>
            </div>
          </div>
        </section>

        <section className="dcard" aria-labelledby="set-prefs">
          <h2 className="dcard__title" id="set-prefs">Preferences</h2>
          <Toggle checked={emailUpdates} onChange={setEmailUpdates} label="Email updates" hint="Shipping news and new cities." />
          <Toggle checked={sound} onChange={(v) => { setSoundState(v); setSound(v) }} label="Game sounds" hint="Little blips and chimes in the games." />
          <Toggle checked={reduceMotion} onChange={setReduceMotion} label="Reduce motion" hint="Turns off animations in the dashboard. Your device setting is followed too." />
        </section>

        <section className="dcard" aria-labelledby="set-cities">
          <h2 className="dcard__title" id="set-cities">City preferences</h2>
          <p className="dcard__text">Boxes stay a surprise, but you can nudge the odds. A demo setting: it doesn’t change real picks.</p>
          <ul className="prefchips">
            {PREF_CITIES.map((c) => {
              const v = prefs[c.city]
              return (
                <li key={c.id} className={`prefchip${v ? ` is-${v}` : ''}`}>
                  <span className="prefchip__name"><span aria-hidden="true">{c.emoji}</span> {c.city}</span>
                  <button type="button" className="prefchip__btn" aria-pressed={v === 'love'} aria-label={`Love ${c.city}`} onClick={() => setPref(c.city, 'love')}>♥</button>
                  <button type="button" className="prefchip__btn" aria-pressed={v === 'avoid'} aria-label={`Avoid ${c.city}`} onClick={() => setPref(c.city, 'avoid')}>⊘</button>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="dcard" aria-labelledby="set-ship">
          <h2 className="dcard__title" id="set-ship">Shipping address</h2>
          <p className="dcard__text">Demo form only. Nothing you type here is saved or sent.</p>
          <Field label="Address line 1">{(id) => <input id={id} className="input" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} autoComplete="address-line1" />}</Field>
          <Field label="Address line 2 (optional)">{(id) => <input id={id} className="input" value={addr.line2} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} autoComplete="address-line2" />}</Field>
          <div className="set-row set-row--3">
            <Field label="City">{(id) => <input id={id} className="input" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} autoComplete="address-level2" />}</Field>
            <Field label="State">{(id) => <input id={id} className="input" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} autoComplete="address-level1" />}</Field>
            <Field label="ZIP code">{(id) => <input id={id} className="input" inputMode="numeric" value={addr.zip} onChange={(e) => setAddr({ ...addr, zip: e.target.value })} autoComplete="postal-code" />}</Field>
          </div>
        </section>

        <section className="dcard set-plan" aria-labelledby="set-plan">
          <div>
            <h2 className="dcard__title" id="set-plan">Plan</h2>
            <p className="set-plan__name">{current?.name ?? 'No plan'} <span className="tag">Sample · ${current?.price ?? 0}/mo</span></p>
            <p className="dcard__text">{current?.blurb}</p>
          </div>
          <button type="button" className="btn btn--ghost" onClick={openUpgrade}>Change plan</button>
        </section>

        <div className="set-save"><button type="submit" className="btn btn--forest">Save changes</button></div>

        <section className="dcard set-danger" aria-labelledby="set-danger">
          <div>
            <h2 className="dcard__title" id="set-danger">Progress and sign-out</h2>
            <p className="dcard__text">
              Reset clears XP, places, quiz scores, postcards and game bests on this device.
              {mode === 'server' ? ' Opened cities and missions stay on your account.' : ' It also seals your cities again.'}
            </p>
          </div>
          <div className="set-danger__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(true)}>Reset progress</button>
            <button type="button" className="btn btn--danger" onClick={onSignOut}><IconSignOut className="dicon" />Sign out</button>
          </div>
        </section>
      </form>

      {confirmReset && (
        <Modal onClose={() => setConfirmReset(false)} title="Reset progress on this device?">
          <p className="dmodal__lede">This can’t be undone. XP, places, quiz scores, postcards and game bests go back to zero.</p>
          <div className="dmodal__actions">
            <button type="button" className="btn btn--danger" onClick={resetProgress}>Reset progress</button>
            <button type="button" className="btn btn--ghost" data-autofocus onClick={() => setConfirmReset(false)}>Keep it</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
