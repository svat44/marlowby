import { useState } from 'react'
import { IconBolt, IconCheck, IconChevronLeft, IconChevronRight, IconClock, IconFlame } from '../../components/Icons'
import { CITIES, CURRENT_ITEMS, GOAL, LATEST, RECEIVED, SHIP_DAY, STREAK, TRIVIA, levelTitle, pad, parts, shipDate, useNow } from './data'
import { useXp } from './xp'
import { IconStar } from './ui'

const monthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

/* The hero: the monthly box is a random mystery city, so the city stays hidden until it arrives. */
export function MysteryHeroCard({ onSeeBoxes }: { onSeeBoxes: () => void }) {
  const [tracked, setTracked] = useState(false)
  const now = useNow()
  const ship = shipDate(0, now)
  const t = parts(ship.getTime() - now.getTime())
  const left = CITIES.length - RECEIVED.length
  return (
    <section className="dcard dcard--hero dash-hero" aria-labelledby="hero-title">
      <div className="dash-hero__art" aria-hidden="true">
        <span className="dash-hero__spark dash-hero__spark--a" />
        <span className="dash-hero__spark dash-hero__spark--b" />
        <span className="dash-hero__spark dash-hero__spark--c" />
        <div className="dash-hero__crate"><span>?</span></div>
      </div>
      <div className="dash-hero__body">
        <p className="dcard__eyebrow">Your monthly mystery box</p>
        <h2 id="hero-title" className="dash-hero__city">Mystery box arrives in {t.d} {t.d === 1 ? 'day' : 'days'}</h2>
        <p className="dash-hero__line">Which city? Nobody knows, not even us until the dice are rolled. {left} cities are still waiting for you.</p>

        <div className="dash-hero__clock" role="timer" aria-label={`Ships ${monthDay.format(ship)}: ${t.d} days, ${t.h} hours, ${t.m} minutes`}>
          <p className="dash-hero__ships"><IconClock className="dicon" /> Ships {monthDay.format(ship)} (sample date)</p>
          <ul aria-hidden="true">
            <li><strong>{pad(t.d)}</strong><span>days</span></li>
            <li><strong>{pad(t.h)}</strong><span>hrs</span></li>
            <li><strong>{pad(t.m)}</strong><span>min</span></li>
            <li><strong>{pad(t.s)}</strong><span>sec</span></li>
          </ul>
        </div>

        <div className="dash-hero__actions">
          <button type="button" className="dbtn dbtn--paper dash-hero__track" onClick={() => setTracked(true)}>Track box</button>
          <button type="button" className="dbtn dbtn--glass" onClick={onSeeBoxes}>See all 12 cities</button>
        </div>
        <p className="dash-hero__note" role="status">{tracked ? 'Sample demo: nothing really ships, so there is nothing to track yet.' : ''}</p>
      </div>
    </section>
  )
}

/* Level badge + animated XP bar. */
export function XpCard() {
  const { xp, level, into, next } = useXp()
  const pct = Math.round((into / next) * 100)
  return (
    <section className="dcard dash-xp" aria-labelledby="xp-title">
      <div className="dash-xp__badge" aria-hidden="true"><span>LVL</span><strong>{level}</strong></div>
      <div className="dash-xp__main">
        <div className="dash-xp__row">
          <div>
            <p className="dcard__eyebrow">Explorer level</p>
            <h2 className="dcard__title" id="xp-title">{levelTitle(level)}</h2>
          </div>
          <p className="dash-xp__count"><IconBolt className="dicon" /><strong>{into}</strong> / {next} XP</p>
        </div>
        <div className="dxp" role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={next} aria-valuenow={into} aria-valuetext={`${into} of ${next} XP, ${next - into} to level ${level + 1}`}>
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="dcard__text">{next - into} XP to Level {level + 1}. Play a challenge to earn more. {xp} XP in total.</p>
      </div>
    </section>
  )
}

export function StreakCard() {
  const last = STREAK.recent.length - 1
  return (
    <section className="dcard dash-streak" aria-labelledby="streak-title">
      <p className="dcard__eyebrow">Explore streak</p>
      <div className="dash-streak__hero">
        <div className="dash-streak__glow" aria-hidden="true"><IconFlame className="dash-streak__flame" /></div>
        <p className="dash-streak__num" id="streak-title"><strong>{STREAK.weeks}</strong><span>week streak</span></p>
      </div>
      <p className="dash-streak__line">You are on fire. Find one new thing this week to keep it burning.</p>
      <ul className="dash-streak__weeks" aria-label={`Last ${STREAK.recent.length} weeks`}>
        {STREAK.recent.map((on, n) => (
          <li key={n} className={`${on ? 'is-on' : ''}${n === last ? ' is-current' : ''}`}>
            <span className="visually-hidden">{n === last ? 'This week: ' : `${last - n} weeks ago: `}{on ? 'found something' : 'no finds'}</span>
            {on && <IconCheck className="dicon" />}
          </li>
        ))}
      </ul>
      <p className="dash-streak__best"><IconStar className="dicon" /> Best streak: <strong>{STREAK.best} weeks</strong></p>
    </section>
  )
}

export function GoalCard() {
  const [done, setDone] = useState(GOAL.done)
  const pct = (done / GOAL.total) * 100
  return (
    <section className="dcard dash-goal" aria-labelledby="goal-title">
      <p className="dcard__eyebrow">Monthly find goal</p>
      <p className="dash-goal__num" id="goal-title"><strong>{done}</strong><span>/ {GOAL.total}</span></p>
      <p className="dcard__text">items explored from your {LATEST.city} box and guide</p>
      <div className="dprogress" role="progressbar" aria-label="Monthly find goal" aria-valuemin={0} aria-valuemax={GOAL.total} aria-valuenow={done} aria-valuetext={`${done} of ${GOAL.total} items explored`}>
        <span style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <div className="dash-goal__foot">
        <p>{GOAL.total - done > 0 ? `${GOAL.total - done} to go` : 'Goal reached'}</p>
        <button type="button" className="dbtn dbtn--ghost" disabled={done >= GOAL.total} onClick={() => setDone((n) => Math.min(GOAL.total, n + 1))}>Log a find</button>
      </div>
    </section>
  )
}

export function MonthCard() {
  const now = useNow(60_000)
  const [offset, setOffset] = useState(0)
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
  const ship = shipDate(0, now)
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  const strip = Array.from({ length: 7 }, (_, n) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + n - 3))
  const planned = sameDay(day, ship)
    ? { title: 'Mystery box ships', detail: `Day ${SHIP_DAY}: this month’s mystery box leaves the warehouse (sample date). The city stays a surprise until it arrives.` }
    : null
  return (
    <section className="dcard dash-month" aria-labelledby="month-title">
      <div className="dash-month__head">
        <div>
          <p className="dcard__eyebrow">This month</p>
          <h2 className="dcard__title" id="month-title">{new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(day)}</h2>
        </div>
        <div className="dash-month__arrows">
          <button type="button" className="dicon-btn" aria-label="Previous day" onClick={() => setOffset(offset - 1)}><IconChevronLeft className="dicon" /></button>
          <button type="button" className="dicon-btn" aria-label="Next day" onClick={() => setOffset(offset + 1)}><IconChevronRight className="dicon" /></button>
        </div>
      </div>
      <ul className="dash-month__days" aria-label="Days">
        {strip.map((d, n) => (
          <li key={d.toISOString()}>
            <button type="button" className={`dash-month__day${n === 3 ? ' is-active' : ''}${sameDay(d, now) ? ' is-today' : ''}${sameDay(d, ship) ? ' has-event' : ''}`} aria-pressed={n === 3} aria-label={new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(d)} onClick={() => setOffset(offset + n - 3)}>
              <span>{new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(d)}</span>
              <strong>{d.getDate()}</strong>
            </button>
          </li>
        ))}
      </ul>
      <div className="dash-month__list" aria-live="polite">
        {planned ? (
          <div className="dash-month__item"><strong>{planned.title}</strong><p>{planned.detail}</p></div>
        ) : (
          <div className="dash-month__empty"><strong>Nothing planned</strong><p>{new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(day)} is open for exploring.</p></div>
        )}
      </div>
    </section>
  )
}

export function TriviaCard() {
  const q = TRIVIA[LATEST.city]
  const now = useNow()
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  const t = parts(midnight.getTime() - now.getTime())
  const [pick, setPick] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const answered = pick !== null
  return (
    <section className="dcard dash-trivia" aria-labelledby="trivia-title">
      <div className="dash-trivia__head">
        <p className="dcard__eyebrow">Daily city question</p>
        <span className={`dtag${answered ? ' dtag--done' : ''}`}>{answered ? 'Answered' : 'Not answered'}</span>
      </div>
      <h2 className="dash-trivia__q" id="trivia-title">{q.question}</h2>
      <ul className="dash-trivia__options">
        {q.options.map((o, n) => {
          const state = revealed ? (n === q.answer ? ' is-right' : n === pick ? ' is-wrong' : '') : n === pick ? ' is-picked' : ''
          return (
            <li key={o}>
              <button type="button" className={`dash-trivia__option${state}`} disabled={revealed} aria-pressed={n === pick} onClick={() => setPick(n)}>{o}</button>
            </li>
          )
        })}
      </ul>
      {revealed ? (
        <p className="dash-trivia__why" role="status"><strong>{pick === q.answer ? 'Right. ' : `It was ${q.options[q.answer]}. `}</strong>{q.why}</p>
      ) : (
        <div className="dash-trivia__foot">
          <p className="dash-trivia__timer" role="timer" aria-label="Time until the answer is revealed"><IconClock className="dicon" /> Reveals in <strong>{pad(t.h)}:{pad(t.m)}:{pad(t.s)}</strong></p>
          <button type="button" className="dbtn dbtn--ghost" disabled={!answered} onClick={() => setRevealed(true)}>Reveal now</button>
        </div>
      )}
    </section>
  )
}

export function PassportCard({ onOpen }: { onOpen: () => void }) {
  const stamped = RECEIVED.length
  return (
    <section className="dcard dash-passport" aria-labelledby="passport-title">
      <div className="dash-passport__head">
        <div>
          <p className="dcard__eyebrow">City passport</p>
          <h2 className="dcard__title" id="passport-title">{stamped} of {CITIES.length} stamps</h2>
        </div>
      </div>
      <ul className="dash-passport__stamps">
        {CITIES.map((c) => {
          const got = !!c.received
          return (
            <li key={c.city} className={`dash-stamp${got ? ' is-stamped' : ''}`} style={{ ['--stamp' as string]: c.accent }}>
              <span className="dash-stamp__mark" aria-hidden="true">{got ? c.city.split(' ').map((w) => w[0]).join('').slice(0, 2) : '?'}</span>
              <span className="dash-stamp__name">{got ? c.city : 'Mystery'}</span>
              <span className="visually-hidden">{got ? 'stamped' : 'not yet stamped'}</span>
            </li>
          )
        })}
      </ul>
      <p className="dcard__text">Your {LATEST.city} box has {CURRENT_ITEMS.length} finds waiting in the guide.</p>
      <button type="button" className="dbtn dbtn--ghost" onClick={onOpen}>Open passport</button>
    </section>
  )
}
