import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePageTitle } from '../../../components/page/usePageTitle'
import { IconCheck, IconClock } from '../../../components/Icons'
import { useCollection, explored, type CityState } from '../collection'
import { useDash } from '../ctx'
import { CodeForm } from '../CodeForm'
import { dayNumber, greeting, parts, shipDate, useNow } from '../data'
import { QUESTION_POOL, photo, photoSet } from '../guides'
import { GAMES } from '../games'
import { award, dayKey, levelTitle, streakOf, update, useStore, useXp } from '../store'
import { Bar, IconGamepad, IconKey, IconLock, Ring, fmtDate, shuffled } from '../ui'

export default function HomePage({ name }: { name: string }) {
  usePageTitle('Dashboard')
  const now = useNow(30_000)
  const navigate = useNavigate()
  const { cities, ownedCount } = useCollection()
  const explorerName = name.split(/\s+/)[0]
  const openedCities = cities.filter((c) => c.owned).sort((a, b) => (b.openedAt ?? 0) - (a.openedAt ?? 0))
  const sealedCities = cities.filter((c) => !c.owned)
  const collectionNote =
    ownedCount === 0
      ? 'Your first city is one code away. It’s printed on the card under the lid.'
      : ownedCount === cities.length
        ? 'Every sample city is open. Now finish the maps.'
        : `${ownedCount} of ${cities.length} cities open. ${sealedCities[0].guide.name} is still sealed.`

  return (
    <div className="dpage dpage--home">
      <div className="home-layout">
        <div className="home-layout__main">
          <header className="home-heading"><div><h1 className="phead__title" tabIndex={-1} data-page-heading>Your discoveries</h1><p className="home-heading__intro">Small finds. A little further from the everyday.</p></div><p>{fmtDate(now.getTime(), { month: 'long', day: 'numeric' })}</p></header>
          <section className="home-code" aria-labelledby="home-code-title"><div className="home-code__heading"><h2 id="home-code-title">Have a new box?</h2><p>Enter the code on your city card.</p></div><CodeForm compact onOpened={({ city, xp }) => navigate(`/dashboard/cities/${city.guide.slug}`, { state: { opened: true, xp } })}/></section>
          {openedCities[0] ? <ContinueCard city={openedCities[0]} /> : <FirstCode />}
          <Collection cities={cities} />
          <TodayGame />
          <DailyQuestion />
        </div>
        <aside className="home-layout__rail" aria-label="Your explorer profile">
          <header className="home-profile"><span className="home-profile__avatar" aria-hidden="true">{explorerName.slice(0,1).toUpperCase()}</span><h2>{greeting(now)}, {explorerName}.</h2><p>{collectionNote}</p><Link to="/dashboard/settings">Your account ↗</Link></header>
          <LevelCard />
          <Week />
          <NextBox now={now} />
        </aside>
      </div>
    </div>
  )
}

function ContinueCard({ city }: { city: CityState }) {
  const s = useStore()
  const { openCode } = useDash()
  const g = city.guide
  const pct = explored(city, s)
  const visited = (s.visited[g.slug] ?? []).length
  const missions = city.missions.filter((m) => m.done).length
  return (
    <section className="hcard hcard--photo hgrid__hero" aria-labelledby="h-continue">
      <img className="hcard__bg" src={photo(g.slug, 960)} srcSet={photoSet(g.slug)} sizes="(min-width: 1100px) 760px, 100vw" alt="" />
      <div className="hcard__body">
        <h2 id="h-continue" className="hcard__title hcard__title--xl">Keep exploring {g.name}</h2>
        <p className="hcard__meta">Opened {city.openedAt ? fmtDate(city.openedAt) : 'recently'} · {Math.round(pct * 100)}% explored</p>
        <ul className="chips chips--photo">
          <li>{missions} of {city.missions.length || 4} missions</li>
          <li>{visited} of {g.spots.length} places</li>
          <li>Quiz best {s.quiz[g.slug] ?? 0} of {g.quiz.length}</li>
        </ul>
        <div className="hcard__actions">
          <Link className="btn btn--mustard" to={`/dashboard/cities/${g.slug}`}>Open {g.name}</Link>
          <button type="button" className="btn btn--glass" onClick={openCode}><IconKey className="dicon" />Enter another code</button>
        </div>
      </div>
      <p className="hcard__credit">Photo: {g.box.photo.author} · {g.box.photo.license.name}</p>
    </section>
  )
}

function FirstCode() {
  const { openCode } = useDash()
  return (
    <section className="hcard hcard--kraft hgrid__hero" aria-labelledby="h-first">
      <img className="home-box-photo" src="/media/editorial/marlowby-signin.png" width="1448" height="1086" alt="A Marlowby box filled with coffee, pralines, hot sauce and a city guide." />
      <div className="hcard__body">
        <h2 id="h-first" className="hcard__title hcard__title--xl">Open your first city</h2>
        <p className="hcard__text">Your box is just the beginning. Unlock local places, stories and challenges with the card inside.</p>
        <button type="button" className="btn btn--forest" onClick={openCode}>Unlock your city <span aria-hidden="true">↗</span></button>
      </div>
    </section>
  )
}

function LevelCard() {
  const { xp, level, into, next } = useXp()
  const s = useStore()
  return (
    <section className="hcard hcard--night" aria-labelledby="h-level">
      <div className="level">
        <div className="level__ring">
          <Ring value={into / next} size={104} stroke={9} />
          <span className="level__num" aria-hidden="true">{level}</span>
        </div>
        <div>
          <h2 id="h-level" className="hcard__title">{levelTitle(level)}<span className="visually-hidden">, level {level}</span></h2>
          <p className="hcard__meta">{next - into} XP to level {level + 1} · <span key={xp} className="marlowby-number">{xp.toLocaleString()}</span> XP in all</p>
        </div>
      </div>
      {s.log.length ? (
        <ul className="xplog" aria-label="Recent XP">
          {s.log.slice(0, 3).map((e) => (
            <li key={e.at + e.why}><span>{e.why}</span><b>+{e.xp}</b></li>
          ))}
        </ul>
      ) : (
        <p className="hcard__text">Open a city, finish missions and play games to earn XP.</p>
      )}
      <Link className="hcard__link" to="/dashboard/rewards">See rewards</Link>
    </section>
  )
}

function Collection({ cities }: { cities: CityState[] }) {
  const n = cities.filter((c) => c.owned).length
  return (
    <section className="hcard hgrid__wide" aria-labelledby="h-coll">
      <div className="hcard__head">
        <h2 id="h-coll" className="hcard__title">Your collection</h2>
        <p className="hcard__meta">{n} of {cities.length} open</p>
        <Link className="hcard__link" to="/dashboard/cities">All cities</Link>
      </div>
      <ul className="strip">
        {cities.map((c) => (
          <li key={c.guide.slug}>
            <Link to={`/dashboard/cities/${c.guide.slug}`} className={`stamp${c.owned ? ' is-open' : ''}`} style={{ ['--city' as string]: c.guide.box.accent }}>
              <span className="stamp__art">
                <img src={photo(c.guide.slug, 480)} alt="" loading="lazy" />
                {!c.owned && <span className="home-city-lock"><IconLock className="dicon" /></span>}
              </span>
              <span className="stamp__name">{c.guide.name}</span>
              <span className="stamp__state">{c.owned ? `${c.guide.state} · open` : 'Sealed'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function NextBox({ now }: { now: Date }) {
  const ship = shipDate(now)
  const { d, h, m } = parts(ship.getTime() - now.getTime())
  return (
    <section className="hcard hgrid__quarter" aria-labelledby="h-next">
      <h2 id="h-next" className="hcard__title">Next box ships</h2>
      <p className="hcard__meta"><IconClock className="dicon" /> {fmtDate(ship.getTime(), { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <p className="countdown" aria-label={`${d} days, ${h} hours and ${m} minutes`}>
        <span><b>{d}</b> days</span>
        <span><b>{h}</b> hrs</span>
        <span><b>{m}</b> min</span>
      </p>
      <p className="hcard__text">Boxes ship on the 15th in this sample schedule. The city stays a surprise until it lands.</p>
    </section>
  )
}

const DAILY_XP = 20

function DailyQuestion() {
  const s = useStore()
  const today = dayKey()
  const n = dayNumber()
  const q = QUESTION_POOL[n % QUESTION_POOL.length]
  const order = useMemo(() => shuffled(q.options.map((_, i) => i), n), [q, n])
  const answer = s.daily?.date === today ? s.daily : null
  const [earned, setEarned] = useState(0)

  function choose(i: number) {
    if (answer) return
    const correct = i === q.answer
    update((d) => { d.daily = { date: today, correct, choice: i } })
    if (correct) setEarned(award(DAILY_XP, 'Daily city question', `daily:${today}`))
  }

  return (
    <section className="hcard hgrid__half" aria-labelledby="h-daily">
      <h2 id="h-daily" className="hcard__title">Today’s city question</h2>
      <p className="hcard__meta">{q.city} · {DAILY_XP} XP for a right answer</p>
      <p className="daily__q">{q.q}</p>
      <ul className="daily__options">
        {order.map((i) => {
          const picked = answer?.choice === i
          const right = !!answer && i === q.answer
          return (
            <li key={i}>
              <button type="button" className={`option${right ? ' is-right' : ''}${picked && !right ? ' is-wrong' : ''}`} disabled={!!answer} aria-pressed={picked} onClick={() => choose(i)}>
                {q.options[i]}
                {right && <IconCheck className="dicon" />}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="daily__result" aria-live="polite">
        {answer && (answer.correct ? `Right${earned ? `, +${earned} XP` : ''}. ` : 'Not quite. ')}
        {answer && q.why}
      </p>
    </section>
  )
}

function TodayGame() {
  const s = useStore()
  const game = GAMES[dayNumber() % GAMES.length]
  const done = !!s.played[dayKey()]
  const best = s.best[game.id] ?? 0
  return (
    <section className="hcard hcard--forest hgrid__wide" aria-labelledby="h-game" style={{ ['--game' as string]: game.accent }}>
      <span className="home-game-icon" aria-hidden="true"><IconGamepad className="dicon" /></span>
      <div className="hcard__body">
        <h2 id="h-game" className="hcard__title">Today’s challenge: {game.title}</h2>
        <p className="hcard__meta">{game.city} · score {game.goal.toLocaleString()} {game.unit} or more for a 50 XP bonus</p>
        <p className="hcard__stat">{done ? <><IconCheck className="dicon" /> Done for today</> : best ? <>Your best so far: {best.toLocaleString()}</> : 'Not played yet'}</p>
      </div>
      <Link className="btn btn--mustard" to={`/dashboard/play?game=${game.id}`}>Play {game.title}</Link>
    </section>
  )
}

function Week() {
  const s = useStore()
  const days = new Set(s.days)
  const today = new Date()
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today)
    d.setDate(today.getDate() - 6 + i)
    return d
  })
  const streak = streakOf(s.days)
  return (
    <section className="hcard hgrid__quarter" aria-labelledby="h-week">
      <h2 id="h-week" className="hcard__title">This week</h2>
      <p className="hcard__meta">{streak === 1 ? '1 day in a row' : `${streak} days in a row`}</p>
      <ol className="week">
        {week.map((d) => {
          const on = days.has(dayKey(d))
          const label = fmtDate(d.getTime(), { weekday: 'long' })
          return (
            <li key={dayKey(d)} className={on ? 'is-on' : ''}>
              <span className="week__dot">{on && <IconCheck className="dicon" />}</span>
              <span aria-hidden="true">{label.slice(0, 2)}</span>
              <span className="visually-hidden">{label}: {on ? 'explored' : 'not yet'}</span>
            </li>
          )
        })}
      </ol>
      <Bar value={Math.min(1, streak / 7)} label={`${streak} of 7 days`} />
    </section>
  )
}
