import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { PageHeader } from '../components/page/PageHeader'
import { BoxRender } from '../components/page/BoxRender'
import { usePageTitle } from '../components/page/usePageTitle'
import { PLANS, PLANS_NOTE, type Plan } from '../data/plans'
import './SignUp.css'

type PlanId = Plan['id']
type FieldKey = 'name' | 'email' | 'street' | 'city' | 'state' | 'zip' | 'recipient' | 'terms'
type Errors = Partial<Record<FieldKey, string>>

type Values = {
  name: string
  email: string
  street: string
  city: string
  state: string
  zip: string
  gift: boolean
  recipient: string
  giftMessage: string
  terms: boolean
}

const STATES: [string, string][] = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
  ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['FL', 'Florida'], ['GA', 'Georgia'],
  ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'], ['IA', 'Iowa'],
  ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'], ['MD', 'Maryland'],
  ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'], ['MS', 'Mississippi'], ['MO', 'Missouri'],
  ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'],
  ['NM', 'New Mexico'], ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'],
  ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'],
  ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'],
  ['VA', 'Virginia'], ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
  ['DC', 'District of Columbia'],
]

const EMPTY_VALUES: Values = {
  name: '',
  email: '',
  street: '',
  city: '',
  state: '',
  zip: '',
  gift: false,
  recipient: '',
  giftMessage: '',
  terms: false,
}

// Order matters: the first invalid field in this list gets focus on submit.
const FIELD_ORDER: FieldKey[] = ['name', 'email', 'street', 'city', 'state', 'zip', 'recipient', 'terms']

const FIELD_IDS: Record<FieldKey, string> = {
  name: 'su-name',
  email: 'su-email',
  street: 'su-street',
  city: 'su-city',
  state: 'su-state',
  zip: 'su-zip',
  recipient: 'su-recipient',
  terms: 'su-terms',
}

const GIFT_MESSAGE_MAX = 200
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ZIP_RE = /^\d{5}(-\d{4})?$/

function isPlanId(v: string | null): v is PlanId {
  return PLANS.some((p) => p.id === v)
}

function planFromParam(v: string | null): PlanId {
  return isPlanId(v) ? v : 'explorer'
}

function getPlan(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0]
}

function validate(v: Values): Errors {
  const e: Errors = {}
  const name = v.name.trim()
  if (!name) e.name = 'Enter your full name'
  else if (name.length < 2) e.name = 'Enter at least 2 characters for your name'

  const email = v.email.trim()
  if (!EMAIL_RE.test(email)) e.email = 'Enter your email, like name@example.com'

  if (!v.street.trim()) e.street = 'Enter your street address, like 12 Main St'
  if (!v.city.trim()) e.city = 'Enter your city'
  if (!v.state) e.state = 'Choose a state'
  if (!ZIP_RE.test(v.zip.trim())) e.zip = 'Enter a 5-digit ZIP code, like 10001'

  if (v.gift && !v.recipient.trim()) e.recipient = 'Enter the recipient’s name'
  if (!v.terms) e.terms = 'Tick this box to continue. It confirms this is a demo'
  return e
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="signup__error">
      <span aria-hidden="true">!</span>{' '}
      {message}
    </p>
  )
}

type TextFieldProps = {
  id: string
  label: string
  value: string
  error?: string
  inputRef: (el: HTMLInputElement | null) => void
  onChange: (value: string) => void
  onBlur: () => void
  autoComplete?: string
  type?: string
  inputMode?: 'numeric' | 'text'
}

function TextField({
  id,
  label,
  value,
  error,
  inputRef,
  onChange,
  onBlur,
  autoComplete,
  type = 'text',
  inputMode,
}: TextFieldProps) {
  const errId = `${id}-error`
  return (
    <div className="signup__field">
      <label className="signup__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        className="signup__input"
        type={type}
        value={value}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errId : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
      <ErrorText id={errId} message={error} />
    </div>
  )
}

function Confirmation({
  firstName,
  plan,
  gift,
  recipient,
  onReset,
}: {
  firstName: string
  plan: Plan
  gift: boolean
  recipient: string
  onReset: () => void
}) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <div className="card signup__done" role="status">
      <h2 ref={headingRef} tabIndex={-1} className="signup__done-title">
        You’re in, {firstName}.
      </h2>
      <p>
        Your {plan.name} plan is set. Your first city will be revealed when your box ships.
      </p>
      {gift && <p>Your gift box for {recipient.trim()} is set.</p>}
      <p className="page__note">Demo only: no payment was taken and nothing was sent.</p>
      <div className="page__actions">
        <Link to="/" className="btn btn--ghost signup__outline">
          Back to the homepage
        </Link>
        <button type="button" className="signup__text-btn" onClick={onReset}>
          Start over
        </button>
      </div>
    </div>
  )
}

export default function SignUp() {
  usePageTitle('Sign up')
  const [searchParams] = useSearchParams()
  const planParam = searchParams.get('plan')
  const giftParam = searchParams.get('gift')
  const reduceMotion = useReducedMotion() ?? false
  const offset = reduceMotion ? 0 : 12

  const [planId, setPlanId] = useState<PlanId>(() => planFromParam(planParam))
  const [values, setValues] = useState<Values>(() => ({ ...EMPTY_VALUES, gift: giftParam === '1' }))
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({})
  const [attempted, setAttempted] = useState(false)
  const [done, setDone] = useState(false)
  const refs = useRef<Partial<Record<FieldKey, HTMLElement | null>>>({})

  // Follow the query string when it changes while the page is open.
  useEffect(() => {
    if (isPlanId(planParam)) setPlanId(planParam)
  }, [planParam])

  useEffect(() => {
    setValues((v) => ({ ...v, gift: giftParam === '1' }))
  }, [giftParam])

  const plan = getPlan(planId)
  const errors = validate(values)
  const errorKeys = FIELD_ORDER.filter((k) => errors[k])
  const summaryKeys = attempted ? errorKeys : []

  // A field shows its error once it has been blurred (touched) or after a submit attempt.
  const errorFor = (k: FieldKey): string | undefined =>
    errors[k] && (attempted || touched[k]) ? errors[k] : undefined

  const setField = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((v) => ({ ...v, [key]: value }))

  const markTouched = (k: FieldKey) => setTouched((t) => ({ ...t, [k]: true }))

  const focusField = (k: FieldKey) => refs.current[k]?.focus()

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setAttempted(true)
    const first = errorKeys[0]
    if (first) {
      focusField(first)
      return
    }
    setDone(true)
  }

  function startOver() {
    setPlanId(planFromParam(planParam))
    setValues({ ...EMPTY_VALUES, gift: giftParam === '1' })
    setTouched({})
    setAttempted(false)
    setDone(false)
  }

  const firstName = values.name.trim().split(/\s+/)[0] ?? ''
  const to = (values.gift ? values.recipient : values.name).trim()
  const place = [values.city.trim(), values.state].filter(Boolean).join(', ')

  return (
    <section className="page signup">
      <PageHeader
        eyebrow="Sign up"
        title="Start your first city box"
        lede="Pick a plan, tell us where to send it, and the next city is on its way."
        note="This is a demonstration form. No payment is taken and nothing is sent."
      />

      <div className="signup__layout page__section">
        <div className="signup__main">
          <AnimatePresence mode="wait" initial={false}>
            {done ? (
              <motion.div
                key="done"
                initial={{ opacity: 0, y: offset }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -offset }}
                transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
              >
                <Confirmation
                  firstName={firstName}
                  plan={plan}
                  gift={values.gift}
                  recipient={values.recipient}
                  onReset={startOver}
                />
              </motion.div>
            ) : (
              <motion.form
                key="form"
                className="card signup__form"
                noValidate
                onSubmit={handleSubmit}
                aria-label="Subscription details"
                initial={{ opacity: 0, y: offset }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -offset }}
                transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
              >
                {summaryKeys.length > 0 && (
                  <div className="signup__alert" role="alert">
                    <p className="signup__alert-title">
                      <span aria-hidden="true">!</span>{' '}
                      {summaryKeys.length === 1
                        ? 'Fix 1 problem to start your box:'
                        : `Fix ${summaryKeys.length} problems to start your box:`}
                    </p>
                    <ul className="signup__alert-list">
                      {summaryKeys.map((k) => (
                        <li key={k}>
                          <a
                            href={`#${FIELD_IDS[k]}`}
                            onClick={(e) => {
                              e.preventDefault()
                              focusField(k)
                            }}
                          >
                            {errors[k]}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <fieldset className="signup__fieldset">
                  <legend className="signup__label">Plan</legend>
                  <div className="signup__plans">
                    {PLANS.map((p) => {
                      const selected = p.id === planId
                      return (
                        <label
                          key={p.id}
                          className={`signup__plan${selected ? ' signup__plan--selected' : ''}`}
                        >
                          <input
                            className="signup__plan-input"
                            type="radio"
                            name="plan"
                            value={p.id}
                            checked={selected}
                            onChange={() => setPlanId(p.id)}
                          />
                          <span className="signup__plan-dot" aria-hidden="true" />
                          <span className="signup__plan-name">
                            {p.name}
                            {p.bestValue && <span className="signup__tag">Best value</span>}
                          </span>
                          <span className="signup__plan-price">${p.price} / month</span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>

                <TextField
                  id={FIELD_IDS.name}
                  label="Full name"
                  value={values.name}
                  error={errorFor('name')}
                  inputRef={(el) => {
                    refs.current.name = el
                  }}
                  onChange={(v) => setField('name', v)}
                  onBlur={() => markTouched('name')}
                  autoComplete="name"
                />

                <TextField
                  id={FIELD_IDS.email}
                  label="Email"
                  type="email"
                  value={values.email}
                  error={errorFor('email')}
                  inputRef={(el) => {
                    refs.current.email = el
                  }}
                  onChange={(v) => setField('email', v)}
                  onBlur={() => markTouched('email')}
                  autoComplete="email"
                />

                <TextField
                  id={FIELD_IDS.street}
                  label="Street address"
                  value={values.street}
                  error={errorFor('street')}
                  inputRef={(el) => {
                    refs.current.street = el
                  }}
                  onChange={(v) => setField('street', v)}
                  onBlur={() => markTouched('street')}
                  autoComplete="street-address"
                />

                <TextField
                  id={FIELD_IDS.city}
                  label="City"
                  value={values.city}
                  error={errorFor('city')}
                  inputRef={(el) => {
                    refs.current.city = el
                  }}
                  onChange={(v) => setField('city', v)}
                  onBlur={() => markTouched('city')}
                  autoComplete="address-level2"
                />

                <div className="signup__pair">
                  <div className="signup__field">
                    <label className="signup__label" htmlFor={FIELD_IDS.state}>
                      State
                    </label>
                    <select
                      id={FIELD_IDS.state}
                      ref={(el) => {
                        refs.current.state = el
                      }}
                      className="signup__input signup__select"
                      value={values.state}
                      autoComplete="address-level1"
                      aria-invalid={errorFor('state') ? true : undefined}
                      aria-describedby={errorFor('state') ? `${FIELD_IDS.state}-error` : undefined}
                      onChange={(e) => setField('state', e.target.value)}
                      onBlur={() => markTouched('state')}
                    >
                      <option value="">Choose a state</option>
                      {STATES.map(([code, name]) => (
                        <option key={code} value={code}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <ErrorText id={`${FIELD_IDS.state}-error`} message={errorFor('state')} />
                  </div>

                  <TextField
                    id={FIELD_IDS.zip}
                    label="ZIP code"
                    value={values.zip}
                    error={errorFor('zip')}
                    inputRef={(el) => {
                      refs.current.zip = el
                    }}
                    onChange={(v) => setField('zip', v)}
                    onBlur={() => markTouched('zip')}
                    autoComplete="postal-code"
                    inputMode="numeric"
                  />
                </div>

                <label className="signup__check">
                  <input
                    type="checkbox"
                    checked={values.gift}
                    onChange={(e) => setField('gift', e.target.checked)}
                  />
                  <span>This is a gift</span>
                </label>

                {values.gift && (
                  <div className="signup__gift">
                    <TextField
                      id={FIELD_IDS.recipient}
                      label="Recipient’s name"
                      value={values.recipient}
                      error={errorFor('recipient')}
                      inputRef={(el) => {
                        refs.current.recipient = el
                      }}
                      onChange={(v) => setField('recipient', v)}
                      onBlur={() => markTouched('recipient')}
                    />

                    <div className="signup__field">
                      <label className="signup__label" htmlFor="su-message">
                        Gift message (optional)
                      </label>
                      <textarea
                        id="su-message"
                        className="signup__input signup__textarea"
                        value={values.giftMessage}
                        maxLength={GIFT_MESSAGE_MAX}
                        aria-describedby="su-message-count"
                        onChange={(e) => setField('giftMessage', e.target.value)}
                      />
                      <p id="su-message-count" className="signup__counter">
                        {values.giftMessage.length} / {GIFT_MESSAGE_MAX}
                      </p>
                    </div>
                  </div>
                )}

                <div className="signup__terms">
                  <label className="signup__check">
                    <input
                      id={FIELD_IDS.terms}
                      ref={(el) => {
                        refs.current.terms = el
                      }}
                      type="checkbox"
                      checked={values.terms}
                      aria-invalid={errorFor('terms') ? true : undefined}
                      aria-describedby={errorFor('terms') ? `${FIELD_IDS.terms}-error` : undefined}
                      onChange={(e) => setField('terms', e.target.checked)}
                      onBlur={() => markTouched('terms')}
                    />
                    <span>I understand this is a demo and no order is placed.</span>
                  </label>
                  <ErrorText id={`${FIELD_IDS.terms}-error`} message={errorFor('terms')} />
                </div>

                <div className="page__actions">
                  <button type="submit" className="btn btn--primary">
                    Start my box
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <aside className="card card--dark signup__summary" aria-labelledby="su-summary-title">
          <div className="signup__box">
            <BoxRender size="clamp(200px, 19vw, 270px)" slide={done ? 0.35 : 0} />
            {/* the shipping label, filled in as the form is typed (the same details are in the summary below) */}
            <div className="signup__label" aria-hidden="true">
              <span>{plan.name} · ${plan.price}/mo</span>
              <strong>{to ? `To: ${to}` : 'To: you'}</strong>
              <span>{place || 'Your address'}</span>
            </div>
            <p className="signup__box-note">{done ? 'On its way.' : 'Your shipping label fills in as you type.'}</p>
          </div>
          <h2 id="su-summary-title" className="signup__summary-title">
            Order summary
          </h2>
          <p className="signup__summary-plan">{plan.name}</p>
          <p className="signup__summary-price">
            ${plan.price} <span>/ month</span>
          </p>
          <dl className="signup__facts">
            <div>
              <dt>First city</dt>
              <dd>Revealed when your box ships</dd>
            </div>
            <div>
              <dt>Ships to</dt>
              <dd>{[to, place].filter(Boolean).join(' · ') || 'Fill in the form'}</dd>
            </div>
            {values.gift && (
              <div>
                <dt>Gift</dt>
                <dd>{values.recipient.trim() ? `For ${values.recipient.trim()}` : 'For your recipient'}</dd>
              </div>
            )}
          </dl>
          <p className="page__note">{PLANS_NOTE}</p>
        </aside>
      </div>
    </section>
  )
}
