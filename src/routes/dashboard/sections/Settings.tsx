import { useId, useState, type FormEvent } from 'react'
import { PLANS } from '../../../data/plans'
import { IconSignOut } from '../../../components/Icons'
import { CITIES } from '../data'
import { useDash } from '../ctx'
import { Toggle } from '../ui'

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'M'

function Field({ label, children }: { label: string; children: (id: string) => React.ReactNode }) {
  const id = useId()
  return <div className="dfield"><label htmlFor={id}>{label}</label>{children(id)}</div>
}

type Pref = 'love' | 'avoid' | null

export default function Settings({ name: initialName, email: initialEmail, onSignOut }: { name: string; email: string; onSignOut: () => void }) {
  const { toast, plan, openUpgrade, reduceMotion, setReduceMotion } = useDash()
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [emailUpdates, setEmailUpdates] = useState(true)
  const [sound, setSound] = useState(true)
  const [prefs, setPrefs] = useState<Record<string, Pref>>({ Miami: 'love', Nashville: 'love' })
  const [addr, setAddr] = useState({ line1: '', line2: '', city: '', state: '', zip: '' })
  const current = PLANS.find((p) => p.id === plan)

  const setPref = (city: string, kind: 'love' | 'avoid') => setPrefs((p) => ({ ...p, [city]: p[city] === kind ? null : kind }))
  const save = (e: FormEvent) => { e.preventDefault(); toast('Settings saved (demo only, nothing is stored on a server).') }

  return (
    <form className="dsec dsettings" onSubmit={save}>
      <section className="dcard dset-profile" aria-labelledby="set-profile">
        <div className="dset-profile__avatar" aria-hidden="true">{initials(name)}</div>
        <div className="dset-profile__fields">
          <h2 className="dcard__title" id="set-profile">Profile</h2>
          <div className="dset-row">
            <Field label="Name">{(id) => <input id={id} className="dinput" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}</Field>
            <Field label="Email">{(id) => <input id={id} className="dinput" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />}</Field>
          </div>
        </div>
      </section>

      <section className="dcard" aria-labelledby="set-prefs">
        <h2 className="dcard__title" id="set-prefs">Preferences</h2>
        <Toggle checked={emailUpdates} onChange={setEmailUpdates} label="Email updates" hint="Shipping news and new challenges." />
        <Toggle checked={sound} onChange={setSound} label="Sound effects" hint="Little pops and chimes in games." />
        <Toggle checked={reduceMotion} onChange={setReduceMotion} label="Reduce motion" hint="Turns off animations on this dashboard." />
      </section>

      <section className="dcard" aria-labelledby="set-cities">
        <h2 className="dcard__title" id="set-cities">City preferences</h2>
        <p className="dcard__text">Boxes stay a surprise, but you can nudge the odds. Tap a heart for cities you would love, or the no-entry for cities to avoid. This is a demo setting and does not change real picks.</p>
        <ul className="dchips">
          {CITIES.map((c) => {
            const v = prefs[c.city]
            return (
              <li key={c.id} className={`dchip${v ? ` is-${v}` : ''}`}>
                <span className="dchip__name"><span aria-hidden="true">{c.emoji}</span> {c.city}</span>
                <button type="button" className="dchip__btn" aria-pressed={v === 'love'} aria-label={`Love ${c.city}`} onClick={() => setPref(c.city, 'love')}>♥</button>
                <button type="button" className="dchip__btn" aria-pressed={v === 'avoid'} aria-label={`Avoid ${c.city}`} onClick={() => setPref(c.city, 'avoid')}>⊘</button>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="dcard" aria-labelledby="set-ship">
        <h2 className="dcard__title" id="set-ship">Shipping address</h2>
        <p className="dcard__text">Demo form only. Nothing you type here is saved or sent anywhere.</p>
        <Field label="Address line 1">{(id) => <input id={id} className="dinput" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} autoComplete="address-line1" />}</Field>
        <Field label="Address line 2 (optional)">{(id) => <input id={id} className="dinput" value={addr.line2} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} autoComplete="address-line2" />}</Field>
        <div className="dset-row dset-row--3">
          <Field label="City">{(id) => <input id={id} className="dinput" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} autoComplete="address-level2" />}</Field>
          <Field label="State">{(id) => <input id={id} className="dinput" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} autoComplete="address-level1" />}</Field>
          <Field label="ZIP code">{(id) => <input id={id} className="dinput" inputMode="numeric" value={addr.zip} onChange={(e) => setAddr({ ...addr, zip: e.target.value })} autoComplete="postal-code" />}</Field>
        </div>
      </section>

      <section className="dcard dset-plan" aria-labelledby="set-plan">
        <div>
          <h2 className="dcard__title" id="set-plan">Plan</h2>
          <p className="dset-plan__name">{current?.name ?? 'No plan'} <span className="dtag">Sample · ${current?.price ?? 0}/mo</span></p>
          <p className="dcard__text">{current?.blurb}</p>
        </div>
        <button type="button" className="dbtn dbtn--ink" onClick={openUpgrade}>Change plan</button>
      </section>

      <div className="dset-save"><button type="submit" className="dbtn dbtn--red">Save changes</button></div>

      <section className="dcard dset-danger" aria-labelledby="set-danger">
        <div>
          <h2 className="dcard__title" id="set-danger">Danger zone</h2>
          <p className="dcard__text">Sign out of this device. Your demo progress stays in this browser.</p>
        </div>
        <button type="button" className="dbtn dbtn--danger" onClick={onSignOut}><IconSignOut className="dicon" /> Sign out</button>
      </section>
    </form>
  )
}
