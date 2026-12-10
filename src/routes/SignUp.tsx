import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { usePageTitle } from '../components/page/usePageTitle'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { PLANS, PLANS_NOTE, type Plan } from '../data/plans'
import './SignUp.css'

type PlanId = Plan['id']
type FieldKey = 'name' | 'email' | 'state' | 'recipient' | 'terms'
type Errors = Partial<Record<FieldKey, string>>

type Values = {
  name: string
  email: string
  /** Only the state: a demo shouldn't collect a real street address. */
  state: string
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
  state: '',
  gift: false,
  recipient: '',
  giftMessage: '',
  terms: false,
}

// Order matters: the first invalid field in this list gets focus on submit.
const FIELD_ORDER: FieldKey[] = ['name', 'email', 'state', 'recipient', 'terms']

const FIELD_IDS: Record<FieldKey, string> = {
  name: 'su-name',
  email: 'su-email',
  state: 'su-state',
  recipient: 'su-recipient',
  terms: 'su-terms',
}

const GIFT_MESSAGE_MAX = 200
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

  if (!v.state) e.state = 'Choose a state'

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
        required
        maxLength={type === 'email' ? 254 : 80}
        dir={type === 'email' ? undefined : 'auto'}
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

/** 1 Plan, 2 Checkout, 3 Done. The current step is bold and underlined, not labelled "(current)". */
function Steps({ step }: { step: 2 | 3 }) {
  return (
    <ol className="co-steps" aria-label="Steps">
      <li className="co-steps__item">
        <span aria-hidden="true">1</span> <Link to="/plans">Plan</Link>
      </li>
      <li className="co-steps__item" aria-current={step === 2 ? 'step' : undefined}>
        <span aria-hidden="true">2</span> Checkout
      </li>
      <li className="co-steps__item" aria-current={step === 3 ? 'step' : undefined}>
        <span aria-hidden="true">3</span> Done
      </li>
    </ol>
  )
}

function Confirmation({ plan, gift, recipient, live, onReset }: { plan: Plan; gift: boolean; recipient: string; live: boolean; onReset: () => void }) {
  return (
    <div className="co-panel co-done" role="status">
      <p>
        {live ? <>Your {plan.name} plan</> : <>In the real sign-up, this is where your {plan.name} plan</>}
        {gift && <>, as a gift for <bdi>{recipient.trim()}</bdi>,</>} {live ? 'is set up on your account. It’s a sample plan, so nothing ships.' : 'would be confirmed.'}
      </p>
      <div className="co-done__actions">
        {live && (
          <Link to="/dashboard" className="co-btn">
            Open my dashboard
          </Link>
        )}
        <Link to="/plans" className={live ? 'signup__text-btn' : 'co-btn'}>
          Back to plans
        </Link>
        {!live && (
          <button type="button" className="signup__text-btn" onClick={onReset}>
            Start over
          </button>
        )}
      </div>
    </div>
  )
}

export default function SignUp() {
  usePageTitle('Try the checkout')
  const [searchParams] = useSearchParams()
  const planParam = searchParams.get('plan')
  const giftParam = searchParams.get('gift')
  const { status, user, setUser } = useAuth()
  // With the demo server running, checkout belongs to an account; without it the page keeps its local-only demo.
  const live = status === 'ready'
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const reduceMotion = useReducedMotion() ?? false
  const offset = reduceMotion ? 0 : 12

  const [planId, setPlanId] = useState<PlanId>(() => planFromParam(planParam))
  const [values, setValues] = useState<Values>(() => ({ ...EMPTY_VALUES, gift: giftParam === '1' }))
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({})
  const [attempted, setAttempted] = useState(false)
  const [done, setDone] = useState(false)
  const refs = useRef<Partial<Record<FieldKey, HTMLElement | null>>>({})
  const titleRef = useRef<HTMLHeadingElement>(null)

  // A signed-in visitor's name and email are already known, so the checkout starts with them filled in.
  useEffect(() => {
    if (!user) return
    setValues((v) => ({ ...v, name: v.name || user.fullName || '', email: v.email || user.email }))
  }, [user])

  // Follow the query string when it changes while the page is open.
  useEffect(() => {
    if (isPlanId(planParam)) setPlanId(planParam)
  }, [planParam])

  useEffect(() => {
    setValues((v) => ({ ...v, gift: giftParam === '1' }))
  }, [giftParam])

  // The finish screen replaces the form, so focus moves to its heading.
  useEffect(() => {
    if (done) titleRef.current?.focus()
  }, [done])

  const plan = getPlan(planId)
  const gate = live && !done && (!user || user.status === 'active')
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
    if (live && user) {
      void finishOnServer()
      return
    }
    setDone(true)
  }

  async function finishOnServer() {
    setSubmitting(true)
    setServerError('')
    try {
      const res = await api.checkout({
        plan: planId,
        fullName: values.name.trim(),
        state: values.state,
        card: { number: '4242 4242 4242 4242', expiry: '12/34', cvc: '123' },
        gift: values.gift ? { recipient: values.recipient, message: values.giftMessage } : {},
      })
      setUser(res.user)
      setDone(true)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation') setServerError(Object.values(err.fields).join(' '))
      else setServerError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function startOver() {
    setPlanId(planFromParam(planParam))
    setValues({ ...EMPTY_VALUES, gift: giftParam === '1' })
    setTouched({})
    setAttempted(false)
    setDone(false)
  }

  return (
    <div className="checkout">
      <header className="checkout__head">
        <Steps step={done ? 3 : 2} />
        <h1 ref={titleRef} tabIndex={-1} className="checkout__title">
          {done ? 'That’s the end of the demo.' : 'Try the checkout.'}
        </h1>
        <p className="checkout__lede">
          {done
            ? live
              ? 'Your plan is saved to your account. No payment was taken and no card was stored.'
              : 'Nothing was saved or sent, and no payment was taken.'
            : 'A preview of how joining will work.'}
        </p>
      </header>

      <p className="checkout__band">
        {live
          ? 'Demo only. No payment is taken and no card is stored. Your account is saved on the demo server on this computer, so don’t reuse a real password.'
          : 'Demo only. No payment is taken and nothing you type is saved or sent. Don’t enter a real card.'}
      </p>

      <div className="checkout__layout">
        <div className="checkout__main">
          <AnimatePresence mode="wait" initial={false}>
            {gate ? (
              <motion.div
                key="gate"
                className="co-panel co-done"
                initial={{ opacity: 0, y: offset }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -offset }}
                transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
              >
                {user ? (
                  <>
                    <h2 className="co-panel__title">You already have a plan</h2>
                    <p>This account is active. Your dashboard is where your cities and challenges live.</p>
                    <div className="co-done__actions"><Link to="/dashboard" className="co-btn">Open my dashboard</Link></div>
                  </>
                ) : (
                  <>
                    <h2 className="co-panel__title">Make an account first</h2>
                    <p>Checkout saves your plan to an account, so you can come back to it. It takes a minute and there’s no payment.</p>
                    <div className="co-done__actions">
                      <Link to={`/sign-in?mode=create&next=${encodeURIComponent(`/subscribe?plan=${planId}${values.gift ? '&gift=1' : ''}`)}`} className="co-btn">Create an account</Link>
                      <Link to={`/sign-in?next=${encodeURIComponent(`/subscribe?plan=${planId}${values.gift ? '&gift=1' : ''}`)}`} className="signup__text-btn">I already have one</Link>
                    </div>
                  </>
                )}
              </motion.div>
            ) : done ? (
              <motion.div
                key="done"
                initial={{ opacity: 0, y: offset }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -offset }}
                transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
              >
                <Confirmation plan={plan} gift={values.gift} recipient={values.recipient} live={live} onReset={startOver} />
              </motion.div>
            ) : (
              <motion.form
                key="form"
                className="co-panel signup__form"
                noValidate
                onSubmit={handleSubmit}
                aria-label="Checkout details"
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
                        ? 'Fix 1 problem to finish the demo:'
                        : `Fix ${summaryKeys.length} problems to finish the demo:`}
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

                <h2 className="co-panel__title">Your details</h2>
                <p className="signup__required">Everything is required except the gift option and gift message.</p>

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
                    required
                    value={values.state}
                    autoComplete="address-level1"
                    aria-invalid={errorFor('state') ? true : undefined}
                    aria-describedby={errorFor('state') ? `${FIELD_IDS.state}-error` : undefined}
                    onChange={(e) => setField('state', e.target.value)}
                    onBlur={() => markTouched('state')}
                  >
                    <option value="">Select a U.S. state</option>
                    {STATES.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <ErrorText id={`${FIELD_IDS.state}-error`} message={errorFor('state')} />
                </div>

                <label className="signup__check">
                  <input type="checkbox" checked={values.gift} onChange={(e) => setField('gift', e.target.checked)} />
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
                        dir="auto"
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

                <div className="co-pay">
                  <div className="co-pay__head">
                    <h2 className="co-panel__title">Payment (demo card)</h2>
                    <span className="co-chip">Test card</span>
                  </div>
                  <p className="signup__required" id="co-card-note">
                    These are fixed test numbers and can’t be changed. There is nothing real to enter.
                  </p>
                  {/* Locked on purpose: disabled, not editable, no autofill, no card-type hints. */}
                  <div className="signup__field">
                    <label className="signup__label" htmlFor="co-card">
                      Card number
                    </label>
                    <input
                      id="co-card"
                      className="signup__input signup__input--locked"
                      value="4242 4242 4242 4242"
                      disabled
                      readOnly
                      autoComplete="off"
                      aria-describedby="co-card-note"
                    />
                  </div>
                  <div className="signup__pair">
                    <div className="signup__field">
                      <label className="signup__label" htmlFor="co-expiry">
                        Expiry
                      </label>
                      <input
                        id="co-expiry"
                        className="signup__input signup__input--locked"
                        value="12/34"
                        disabled
                        readOnly
                        autoComplete="off"
                      />
                    </div>
                    <div className="signup__field">
                      <label className="signup__label" htmlFor="co-cvc">
                        CVC
                      </label>
                      <input
                        id="co-cvc"
                        className="signup__input signup__input--locked"
                        value="123"
                        disabled
                        readOnly
                        autoComplete="off"
                      />
                    </div>
                  </div>
                </div>

                <div className="signup__terms">
                  <label className="signup__check">
                    <input
                      id={FIELD_IDS.terms}
                      ref={(el) => {
                        refs.current.terms = el
                      }}
                      type="checkbox"
                      required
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

                {serverError && (
                  <p className="signup__error" role="alert"><span aria-hidden="true">!</span> {serverError}</p>
                )}

                <button type="submit" className="co-btn co-btn--full" disabled={submitting}>
                  {submitting ? 'Finishing…' : 'Finish the demo'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <aside className="co-panel co-summary" aria-label="Order summary">
          <div className="co-summary__top">
            <h2 className="co-summary__plan">{plan.name}</h2>
            {!done && (
              <Link to="/plans" className="co-summary__change">
                Change plan
              </Link>
            )}
          </div>
          <p className="co-summary__price">
            <span>${plan.price}</span> a month
          </p>
          <ul className="co-summary__list">
            {plan.includes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {values.gift && (
            <p className="co-summary__gift">
              A gift{values.recipient.trim() ? <> for <bdi>{values.recipient.trim()}</bdi></> : ''}
            </p>
          )}
          <p className="co-summary__charge">
            <span>Charged today</span> <strong>$0 (demo)</strong>
          </p>
          <p className="co-summary__note">{PLANS_NOTE}</p>
        </aside>
      </div>
    </div>
  )
}
