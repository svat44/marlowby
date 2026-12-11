import { usePageTitle } from '../../../components/page/usePageTitle'
import { IconCheck } from '../../../components/Icons'
import { useCollection } from '../collection'
import { LEVEL_TITLES, XP_PER_LEVEL, fmtXp, streakOf, useStore, useXp } from '../store'
import { Bar, IconLock, PageHead, fmtDate } from '../ui'

type Badge = { id: string; icon: string; name: string; text: string; have: number; need: number }

export default function RewardsPage() {
  usePageTitle('Rewards')
  const { xp, level, into, next } = useXp()
  const { cities, ownedCount } = useCollection()
  const s = useStore()
  const count = (m: Record<string, string[]>) => Object.values(m).reduce((n, l) => n + l.length, 0)
  const missions = cities.reduce((n, c) => n + c.missions.filter((m) => m.done).length, 0)
  const aced = cities.some((c) => (s.quiz[c.guide.slug] ?? 0) >= c.guide.quiz.length) ? 1 : 0

  const badges: Badge[] = [
    { id: 'first', icon: '📮', name: 'First stamp', text: 'Open your first city.', have: ownedCount, need: 1 },
    { id: 'half', icon: '🧭', name: 'Halfway there', text: 'Open three cities.', have: ownedCount, need: 3 },
    { id: 'full', icon: '🗺️', name: 'Full passport', text: 'Open all six sample cities.', have: ownedCount, need: cities.length },
    { id: 'places', icon: '📍', name: 'Map reader', text: 'Mark ten places as visited.', have: count(s.visited), need: 10 },
    { id: 'taste', icon: '🥨', name: 'Taste tester', text: 'Try twelve finds from your boxes.', have: count(s.tried), need: 12 },
    { id: 'missions', icon: '✅', name: 'Mission control', text: 'Finish eight box missions.', have: missions, need: 8 },
    { id: 'quiz', icon: '🎓', name: 'Quiz whiz', text: 'Get every question right on a city quiz.', have: aced, need: 1 },
    { id: 'post', icon: '💌', name: 'Pen pal', text: 'Write three postcards.', have: s.postcards.length, need: 3 },
    { id: 'streak', icon: '🔥', name: 'Daily habit', text: 'Explore three days in a row.', have: streakOf(s.days), need: 3 },
    { id: 'taxi', icon: '🚕', name: 'Night flyer', text: 'Score 40 in Taxi Flyer.', have: s.best.taxi ?? 0, need: 40 },
    { id: 'dish', icon: '🍕', name: 'Deep dish pro', text: 'Score 200 in Deep Dish Drop.', have: s.best.deepdish ?? 0, need: 200 },
    { id: 'pairs', icon: '🃏', name: 'Sharp memory', text: 'Score 3,000 in Postcard Pairs.', have: s.best.match ?? 0, need: 3000 },
    { id: 'pin', icon: '🎯', name: 'Pin sharp', text: 'Score 4,000 in Pin Drop.', have: s.best.pindrop ?? 0, need: 4000 },
  ]
  const earned = badges.filter((b) => b.have >= b.need).length

  return (
    <div className="dpage">
      <PageHead title="Rewards" meta={`${earned} of ${badges.length} badges · ${fmtXp(xp)} XP`}>Badges for exploring your cities and playing their games. Levels go up every {XP_PER_LEVEL} XP.</PageHead>

      <section className="dcard levels" aria-labelledby="levels-title">
        <div className="levels__head">
          <h2 id="levels-title" className="dcard__title">Level {level}: {LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1]}</h2>
          <p className="dcard__text">{next - into} XP to level {level + 1}</p>
        </div>
        <Bar value={into / next} label={`${into} of ${next} XP toward level ${level + 1}`} />
        <ol className="levels__track">
          {LEVEL_TITLES.map((t, i) => {
            const n = i + 1
            const state = n < level ? 'is-past' : n === level ? 'is-now' : ''
            return (
              <li key={t} className={state}>
                <span className="levels__dot" aria-hidden="true">{n < level ? <IconCheck className="dicon" /> : n}</span>
                <span className="levels__name">{t}</span>
                <span className="levels__xp">{fmtXp((n - 1) * XP_PER_LEVEL)} XP</span>
              </li>
            )
          })}
        </ol>
      </section>

      <ul className="badges">
        {badges.map((b) => {
          const on = b.have >= b.need
          return (
            <li key={b.id} className={`badge${on ? ' is-on' : ''}`}>
              <span className="badge__icon" aria-hidden="true">{on ? b.icon : <IconLock className="dicon" />}</span>
              <h2 className="badge__name">{b.name}</h2>
              <p className="badge__text">{b.text}</p>
              {on ? (
                <p className="badge__done"><IconCheck className="dicon" />Earned</p>
              ) : (
                <>
                  <Bar value={b.have / b.need} label={`${b.name}: ${Math.min(b.have, b.need)} of ${b.need}`} />
                  <p className="badge__progress">{fmtXp(Math.min(b.have, b.need))} of {fmtXp(b.need)}</p>
                </>
              )}
            </li>
          )
        })}
      </ul>

      {s.log.length > 0 && (
        <section className="dcard xphistory" aria-labelledby="xp-history">
          <h2 id="xp-history" className="dcard__title">Recent XP</h2>
          <ul className="xplog xplog--light">
            {s.log.slice(0, 12).map((e) => (
              <li key={e.at + e.why}><span>{e.why}</span><time dateTime={new Date(e.at).toISOString()}>{fmtDate(e.at, { month: 'short', day: 'numeric' })}</time><b>+{e.xp}</b></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
