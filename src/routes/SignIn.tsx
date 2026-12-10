import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'motion/react'
import { usePageTitle } from '../components/page/usePageTitle'
import AuthBox from '../components/page/AuthBox'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import './SignIn.css'

type Mode = 'signin' | 'create'
type Errors = Record<string, string>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_RE = /^[A-Za-z0-9_]{3,32}$/
const EASE = [0.2, 0, 0, 1] as const
// Auto-focus the first field only where there is a pointer and keyboard; on a phone it would throw the keyboard up on arrival.
const canAutoFocus = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches

/** Only follow same-site paths, so a crafted ?next= can't send someone elsewhere after signing in. */
function safeNext(value: string | null): string | null {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : null
}

type FieldProps = {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  hint?: string
  type?: string
  autoComplete?: string
  autoFocus?: boolean
  action?: { label: string; pressed: boolean; onClick: () => void }
}

function Field({ id, label, value, onChange, error, hint, type = 'text', autoComplete, autoFocus, action }: FieldProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined
  return (
    <div className="auth__field">
      <label htmlFor={id}>{label}</label>
      <div className="auth__control">
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
        {action && (
          <button type="button" className="auth__reveal" aria-pressed={action.pressed} onClick={action.onClick}>
            {action.label}
          </button>
        )}
      </div>
      {hint && !error && <p id={`${id}-hint`} className="auth__hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="auth__error"><span aria-hidden="true">!</span> {error}</p>}
    </div>
  )
}

const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } }
const list = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }

export default function SignIn() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { status, user, signIn, register } = useAuth()
  const reduce = useReducedMotion() ?? false
  const shake = useAnimationControls()
  const mode: Mode = params.get('mode') === 'create' ? 'create' : 'signin'
  usePageTitle(mode === 'create' ? 'Create account' : 'Sign in')
  const next = safeNext(params.get('next'))
  const heading = useRef<HTMLHeadingElement>(null)

  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  // Switching modes clears the old messages and puts the screen reader at the new heading.
  useEffect(() => {
    setErrors({})
    setFormError('')
    setShow(false)
  }, [mode])

  // The form isn't on screen until the server check finishes, so the first-field focus waits for it.
  const arrived = useRef(false)
  useEffect(() => {
    if (status !== 'ready' || user || arrived.current) return
    arrived.current = true
    if (canAutoFocus) requestAnimationFrame(() => document.getElementById(mode === 'signin' ? 'auth-identifier' : 'auth-username')?.focus())
  }, [status, user, mode])

  // After a mode switch the old form unmounts and the new one mounts; once that has happened, focus the new heading.
  const [refocus, setRefocus] = useState(0)
  useEffect(() => {
    if (refocus) requestAnimationFrame(() => heading.current?.focus())
  }, [refocus])

  function setMode(m: Mode) {
    const p = new URLSearchParams(params)
    if (m === 'create') p.set('mode', 'create')
    else p.delete('mode')
    setParams(p, { replace: true })
  }

  function fail(next: Errors, message = '') {
    setErrors(next)
    setFormError(message)
    if (!reduce) shake.start({ x: [0, -8, 7, -5, 3, 0], transition: { duration: 0.4 } })
    const first = Object.keys(next)[0]
    if (first) requestAnimationFrame(() => document.getElementById(`auth-${first}`)?.focus())
    else requestAnimationFrame(() => document.getElementById('auth-form-error')?.focus())
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const found: Errors = {}
    if (mode === 'signin') {
      if (!identifier.trim()) found.identifier = 'Enter your username or email.'
      if (!password) found.password = 'Enter your password.'
    } else {
      if (!USERNAME_RE.test(username)) found.username = 'Use 3 to 32 letters, numbers or underscores.'
      if (!EMAIL_RE.test(email.trim())) found.email = 'Enter an email like name@example.com.'
      if (password.length < 8 || password.length > 128) found.password = 'Use 8 to 128 characters.'
    }
    if (Object.keys(found).length) return fail(found)

    setBusy(true)
    setErrors({})
    setFormError('')
    try {
      if (mode === 'signin') {
        const u = await signIn(identifier.trim(), password, remember)
        navigate(u.status === 'active' ? next ?? '/dashboard' : '/subscribe' + (next?.startsWith('/subscribe') ? next.slice('/subscribe'.length) : ''), { replace: true })
      } else {
        await register(username, email.trim(), password)
        navigate(next?.startsWith('/subscribe') ? next : '/subscribe', { replace: true })
      }
    } catch (err) {
      setBusy(false)
      if (err instanceof ApiError && err.offline) return fail({}, 'The demo server stopped responding. Start it and try again.')
      if (err instanceof ApiError && err.code === 'validation') {
        const map: Errors = {}
        for (const [k, v] of Object.entries(err.fields)) map[k] = v
        return fail(map)
      }
      fail({}, err instanceof ApiError ? err.message : 'Something went wrong. Try again.')
    }
  }


  if (status === 'ready' && user) {
    const to = user.status === 'active' ? next ?? '/dashboard' : next?.startsWith('/subscribe') ? next : '/subscribe'
    return <Navigate to={to} replace />
  }

  return (
    <div className="auth">
      <aside className="auth__stage" data-auth-stage>
        <p className="auth__voice" key={mode}>
          <span className="auth__voice-line"><span>{mode === 'signin' ? 'Welcome back' : 'Your first box'}</span></span>
          <span className="auth__voice-line"><span>{mode === 'signin' ? 'to your city.' : 'starts here.'}</span></span>
        </p>
        <div className="auth__box">
          <AuthBox className="auth__canvas" />
        </div>
        <p className="auth__slogan">Explore Your City, One Box at a Time.</p>
      </aside>

      <section className="auth__panel" aria-labelledby="auth-title">
        {status === 'loading' ? (
          <p className="auth__status" role="status">Checking the demo server…</p>
        ) : status === 'offline' ? (
          <div className="auth__offline">
            <p className="auth__eyebrow">Accounts are off</p>
            <h1 id="auth-title" ref={heading} tabIndex={-1} className="auth__title">No server</h1>
            <p className="auth__lede">
              Accounts need the small demo server that runs alongside this site, and it isn’t running here. Everything else works: you can still tour the cities and plans and try the local checkout.
            </p>
            <Link to="/subscribe" className="auth__submit auth__submit--link">Try the checkout</Link>
          </div>
        ) : (
          <div className="auth__wrap">
            <div className="auth__switch" role="group" aria-label="Account">
              <button type="button" aria-pressed={mode === 'signin'} onClick={() => setMode('signin')}>Sign in</button>
              <button type="button" aria-pressed={mode === 'create'} onClick={() => setMode('create')}>Create account</button>
            </div>

            <AnimatePresence mode="wait" initial onExitComplete={() => setRefocus((n) => n + 1)}>
              <motion.div key={mode} variants={list} initial="hidden" animate="show" exit={{ opacity: 0, y: -10, transition: { duration: 0.18 } }}>
                <motion.h1 variants={item} id="auth-title" ref={heading} tabIndex={-1} className="auth__title">
                  {mode === 'signin' ? 'Sign in' : 'Create account'}
                </motion.h1>
                <motion.p variants={item} className="auth__lede">
                  {mode === 'signin'
                    ? 'Pick up where your last box left off.'
                    : 'Make an account first, then try the demo checkout to open your dashboard.'}
                </motion.p>

                <motion.form variants={item} onSubmit={submit} noValidate aria-describedby={formError ? 'auth-form-error' : undefined}>
                  <motion.div animate={shake}>
                    {formError && (
                      <p id="auth-form-error" className="auth__alert" role="alert" tabIndex={-1}>
                        <span aria-hidden="true">!</span> {formError}
                      </p>
                    )}

                    {mode === 'signin' ? (
                      <Field id="auth-identifier" label="Username or email" value={identifier} onChange={setIdentifier} error={errors.identifier} autoComplete="username" />
                    ) : (
                      <>
                        <Field id="auth-username" label="Username" value={username} onChange={setUsername} error={errors.username} hint="3 to 32 letters, numbers or underscores." autoComplete="username" />
                        <Field id="auth-email" label="Email" type="email" value={email} onChange={setEmail} error={errors.email} autoComplete="email" />
                      </>
                    )}

                    <Field
                      id="auth-password"
                      label="Password"
                      type={show ? 'text' : 'password'}
                      value={password}
                      onChange={setPassword}
                      error={errors.password}
                      hint={mode === 'create' ? '8 or more characters.' : undefined}
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      action={{ label: show ? 'Hide' : 'Show', pressed: show, onClick: () => setShow((s) => !s) }}
                    />

                    {mode === 'signin' && (
                      <label className="auth__check">
                        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                        <span>Keep me signed in on this computer</span>
                      </label>
                    )}

                    <button type="submit" className="auth__submit" disabled={busy} aria-busy={busy}>
                      <span>{busy ? (mode === 'signin' ? 'Signing in…' : 'Creating…') : mode === 'signin' ? 'Open my boxes' : 'Make my account'}</span>
                    </button>
                  </motion.div>
                </motion.form>

                <p className="auth__alt">
                  {mode === 'signin' ? (
                    <>New here? <button type="button" className="auth__link" onClick={() => setMode('create')}>Create an account</button></>
                  ) : (
                    <>Already a member? <button type="button" className="auth__link" onClick={() => setMode('signin')}>Sign in</button></>
                  )}
                </p>
                <p className="auth__demo">Sample demo. Nothing is charged, and your account stays on this computer.</p>
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  )
}

/** Where a signed-out visitor is sent from a members-only page. */
export function RequireSignIn({ to }: { to: string }) {
  return <Navigate to={`/sign-in?next=${encodeURIComponent(to)}`} replace />
}
