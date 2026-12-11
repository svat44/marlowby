import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useCollection, type Claimed } from './collection'
import { demoCode, type Guide } from './guides'

/**
 * The box-code form. With `expect`, it is the form on one sealed city's page; without, it opens any city.
 * Demo codes are shown openly: this is a student demo and the sample codes are public.
 */
export function CodeForm({ expect, autoFocus, onOpened, tone = 'light', compact = false }: { expect?: Guide; autoFocus?: boolean; onOpened: (c: Claimed) => void; tone?: 'light' | 'dark'; compact?: boolean }) {
  const { claim, cities } = useCollection()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  useEffect(() => { if (autoFocus) input.current?.focus() }, [autoFocus])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const res = await claim(code)
      if (live.current) setCode('')
      onOpened(res)
    } catch (err) {
      if (!live.current) return
      setError(err instanceof Error ? err.message : 'That code could not be checked.')
      input.current?.focus()
    } finally {
      if (live.current) setBusy(false)
    }
  }

  const fill = (c: string) => {
    setCode(c)
    setError('')
    input.current?.focus()
  }
  const sealed = cities.filter((c) => !c.owned).map((c) => c.guide)

  return (
    <form className={`codeform codeform--${tone}`} onSubmit={submit} noValidate>
      <label className="codeform__label" htmlFor={id}>Box code</label>
      <div className="codeform__row">
        <div className="codeform__entry">
        <input
          ref={input}
          id={id}
          className="codeform__input"
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); if (error) setError('') }}
          placeholder={expect ? `${expect.slug.toUpperCase()}-····` : 'CITY-····'}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={32}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-err` : ''}`}
        />
        <button type="button" className="marlowby-clear" aria-label="Clear box code" disabled={!code || busy} onClick={() => { setCode(''); setError(''); input.current?.focus() }}>×</button>
        </div>
        <button type="submit" className={`btn ${tone === 'dark' ? 'btn--mustard' : 'btn--forest'} codeform__go`} disabled={busy}>
          <span key={busy ? 'checking' : 'ready'} className="marlowby-state">{busy ? 'Checking…' : expect ? `Open ${expect.name}` : 'Open city'}</span>
        </button>
      </div>
      {error && <p id={`${id}-err`} className="codeform__error" role="alert">{error}</p>}
      <details className="codeform__samples" open={compact ? undefined : true}><summary>Sample demo codes</summary><div id={`${id}-hint`} className="codeform__demo">
        {expect ? (
          <p>Demo account? This city’s sample code is <button type="button" className="codechip" onClick={() => fill(demoCode(expect.slug))}>{demoCode(expect.slug)}</button></p>
        ) : sealed.length ? (
          <>
            <p>Sample codes for this demo. Tap one to fill it in.</p>
            <ul className="codechips">
              {sealed.map((g) => <li key={g.slug}><button type="button" className="codechip" onClick={() => fill(demoCode(g.slug))}>{demoCode(g.slug)}</button></li>)}
            </ul>
          </>
        ) : (
          <p>Every sample city is open. New cities arrive with each box.</p>
        )}
      </div></details>
    </form>
  )
}
