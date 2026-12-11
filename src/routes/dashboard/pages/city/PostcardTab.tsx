import { useId, useState, type FormEvent } from 'react'
import type { CityState } from '../../collection'
import { useDash } from '../../ctx'
import { photo } from '../../guides'
import { award, update, useStore } from '../../store'
import { IconCopy, fmtDate } from '../../ui'

const MAX = 240
const POSTCARD_XP = 25
const STAMPS = [
  { name: 'Forest', ink: '#2f6b4f' },
  { name: 'Mustard', ink: '#8a6a10' },
  { name: 'City color', ink: '' },
]

export default function PostcardTab({ city, name }: { city: CityState; name: string }) {
  const g = city.guide
  const s = useStore()
  const { toast } = useDash()
  const id = useId()
  const [to, setTo] = useState('')
  const [from, setFrom] = useState(name.split(/\s+/)[0] ?? '')
  const [message, setMessage] = useState('')
  const [stamp, setStamp] = useState(0)
  const [back, setBack] = useState(false)
  const [error, setError] = useState('')
  const mine = s.postcards.filter((p) => p.city === g.slug)
  const ink = STAMPS[stamp].ink || g.box.accent

  const text = (m = message, t = to, f = from) => `Greetings from ${g.name}!\n\n${t ? `${t},\n` : ''}${m}\n\n${f ? `— ${f}` : ''}`.trim()

  async function copy(t: string) {
    try {
      await navigator.clipboard.writeText(t)
      toast('Postcard text copied.')
    } catch {
      toast('Copying isn’t allowed here. Select the text and copy it instead.')
    }
  }

  function save(e: FormEvent) {
    e.preventDefault()
    if (!message.trim()) {
      setError('Write a few words first.')
      return
    }
    setError('')
    update((d) => {
      d.postcards = [{ id: `${Date.now()}`, city: g.slug, to: to.trim(), from: from.trim(), message: message.trim(), stamp, at: Date.now() }, ...d.postcards].slice(0, 40)
    })
    const got = award(POSTCARD_XP, `Postcard from ${g.name}`, `postcard:${g.slug}`)
    toast(got ? `Postcard saved. +${got} XP` : 'Postcard saved.')
    setMessage('')
    setBack(false)
  }

  return (
    <div className="pctab">
      <div className="tabhead">
        <h2 className="tabhead__title">Send a postcard from {g.name}</h2>
        <p className="tabhead__text">Write it here, then copy the text into a message or onto a real card. Postcards are kept in this browser; nothing is sent.</p>
      </div>
      <div className="pctab__grid">
        <form className="dcard pcform" onSubmit={save} noValidate>
          <div className="field">
            <label htmlFor={`${id}-to`}>To</label>
            <input id={`${id}-to`} className="input" value={to} onChange={(e) => setTo(e.target.value)} maxLength={40} autoComplete="off" placeholder="Someone who’d like it here" />
          </div>
          <div className="field">
            <label htmlFor={`${id}-msg`}>Message</label>
            <textarea
              id={`${id}-msg`}
              className="input input--area"
              value={message}
              onChange={(e) => { setMessage(e.target.value.slice(0, MAX)); if (error) setError('') }}
              rows={5}
              aria-describedby={`${id}-count${error ? ` ${id}-err` : ''}`}
              aria-invalid={error ? true : undefined}
              placeholder={`The best thing about ${g.name} so far…`}
            />
            <p id={`${id}-count`} className="field__hint">{MAX - message.length} characters left</p>
            {error && <p id={`${id}-err`} className="field__error" role="alert">{error}</p>}
          </div>
          <div className="field">
            <label htmlFor={`${id}-from`}>Signed</label>
            <input id={`${id}-from`} className="input" value={from} onChange={(e) => setFrom(e.target.value)} maxLength={40} autoComplete="given-name" />
          </div>
          <fieldset className="field stamps">
            <legend>Stamp</legend>
            {STAMPS.map((st, i) => (
              <label key={st.name} className="stamps__opt">
                <input type="radio" name={`${id}-stamp`} checked={stamp === i} onChange={() => setStamp(i)} />
                <span className="stamps__swatch" style={{ background: st.ink || g.box.accent }} aria-hidden="true" />
                {st.name}
              </label>
            ))}
          </fieldset>
          <div className="pcform__actions">
            <button type="submit" className="btn btn--forest">Save postcard</button>
            <button type="button" className="btn btn--ghost" onClick={() => void copy(text())} disabled={!message.trim()}><IconCopy className="dicon" />Copy text</button>
          </div>
        </form>

        <div className="pcpreview">
          <div className={`postcard${back ? ' is-back' : ''}`}>
            <div className="postcard__face postcard__front" aria-hidden={back}>
              <img src={photo(g.slug, 960)} alt="" />
              <p className="postcard__greet">Greetings from <span>{g.name}</span></p>
            </div>
            <div className="postcard__face postcard__back" aria-hidden={!back}>
              <p className="postcard__msg">{to && <>{to},<br /></>}{message || <span className="postcard__ph">Your message appears here.</span>}{from && <><br /><br />{from}</>}</p>
              <div className="postcard__side">
                <span className="postcard__stamp" style={{ ['--stamp' as string]: ink }}>
                  <b>{g.name}</b>
                  <small>{g.state}</small>
                </span>
                <span className="postcard__lines" aria-hidden="true"><i /><i /><i /></span>
              </div>
            </div>
          </div>
          <button type="button" className="btn btn--ghost btn--sm pcpreview__flip" aria-pressed={back} onClick={() => setBack((b) => !b)}>{back ? 'Show the photo side' : 'Show the message side'}</button>
        </div>
      </div>

      {mine.length > 0 && (
        <section className="pcsaved" aria-labelledby={`${id}-saved`}>
          <h3 id={`${id}-saved`} className="tabhead__title">Your {g.name} postcards</h3>
          <ul>
            {mine.map((p) => (
              <li key={p.id} className="pcsaved__card">
                <p className="pcsaved__meta">{p.to ? `To ${p.to}` : 'No name'} · {fmtDate(p.at)}</p>
                <p className="pcsaved__msg">{p.message}</p>
                <div className="pcsaved__actions">
                  <button type="button" className="btn btn--sm btn--quiet" onClick={() => void copy(text(p.message, p.to, p.from))}><IconCopy className="dicon" />Copy</button>
                  <button type="button" className="btn btn--sm btn--quiet" onClick={() => update((d) => { d.postcards = d.postcards.filter((x) => x.id !== p.id) })}>Delete<span className="visually-hidden"> postcard to {p.to || 'no name'}</span></button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
