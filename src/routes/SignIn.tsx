import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../components/page/usePageTitle'
import { useKraftTheme } from '../components/page/useKraftTheme'
import { useAuth } from '../lib/auth'
import './SignIn.css'

// Auto-focus the first field only where there is a pointer and keyboard; on a phone it would throw the keyboard up on arrival.
const canAutoFocus = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches

/** Only follow same-site paths, so a crafted ?next= can't send someone elsewhere after signing in. */
function safeNext(value: string | null): string | null {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : null
}

const GoogleG = () => (
  <svg className="auth__google-icon" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
)

export default function SignIn() {
  usePageTitle('Sign in')
  useKraftTheme()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user, demoSignIn } = useAuth()
  const next = safeNext(params.get('next'))
  const emailField = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (canAutoFocus) emailField.current?.focus()
  }, [])

  // Demo only: any submit, or the Google button, signs in a local explorer and opens the dashboard.
  function enter(address?: string) {
    if (busy) return
    setBusy(true)
    demoSignIn(address)
    navigate(next ?? '/dashboard', { replace: true })
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    enter(email)
  }

  if (user?.status === 'active' && !busy) return <Navigate to={next ?? '/dashboard'} replace />

  return (
    <div className="auth">
      <aside className="auth__stage">
        <p className="auth__voice">
          <span className="auth__voice-line">Small finds.</span>
          <span className="auth__voice-line">Big stories.</span>
        </p>
        <div className="auth__box">
          <img className="auth__still" src="/media/editorial/marlowby-signin.png" width="1448" height="1086" alt="An open terracotta Marlowby box with chicory coffee, pecan pralines, hot sauce and a New Orleans guide, in warm sunlight." decoding="async" />
        </div>
        <Link className="auth__slogan" to="/cities">Explore the cities ↗</Link>
      </aside>

      <section className="auth__panel" aria-labelledby="auth-title">
        <div className="auth__wrap">
          <h1 id="auth-title" className="auth__title">Sign in</h1>
          <p className="auth__lede">Pick up where your last box left off.</p>

          <form onSubmit={submit} noValidate className="auth__form">
            <div className="auth__field">
              <label htmlFor="auth-email">Email</label>
              <div className="auth__control">
                <input ref={emailField} id="auth-email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" />
              </div>
            </div>
            <div className="auth__field">
              <label htmlFor="auth-password">Password</label>
              <div className="auth__control">
                <input id="auth-password" name="password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Your password" />
                <button type="button" className="auth__reveal" aria-pressed={show} onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
              </div>
            </div>

            <button type="submit" className="auth__submit" disabled={busy} aria-busy={busy}>
              <span>{busy ? 'Signing in…' : 'Sign in'}</span>
            </button>
          </form>

          <p className="auth__or" aria-hidden="true"><span>or</span></p>

          <button type="button" className="auth__google" disabled={busy} onClick={() => enter()}>
            <GoogleG />
            <span>Continue with Google</span>
          </button>

          <p className="auth__alt">New here? <Link to="/plans" className="auth__link">See the plans</Link></p>
          <p className="auth__demo">Sample demo. No real sign-in happens: any entry opens a local explorer account that stays on this computer.</p>
        </div>
      </section>
    </div>
  )
}

/** Where a signed-out visitor is sent from a members-only page. */
export function RequireSignIn({ to }: { to: string }) {
  return <Navigate to={`/sign-in?next=${encodeURIComponent(to)}`} replace />
}
