import { useState } from 'react'
import { IconCheck } from '../../../../components/Icons'
import { MISSION_XP, useCollection, type CityState } from '../../collection'
import { useDash } from '../../ctx'
import { award } from '../../store'
import { Bar } from '../../ui'
import type { Goal } from '../CityPage'

const GOAL_TAB: Record<string, string> = { places: 'map', finds: 'box', quiz: 'quiz', postcard: 'postcard' }
const GOAL_CTA: Record<string, string> = { places: 'Open the map', finds: 'See the box', quiz: 'Take the quiz', postcard: 'Write one' }

export default function MissionsTab({ city, goals, onGo }: { city: CityState; goals: Goal[]; onGo: (tab: string) => void }) {
  const g = city.guide
  const { setMission, mode } = useCollection()
  const { toast } = useDash()
  const [busy, setBusy] = useState<number | null>(null)
  const done = city.missions.filter((m) => m.done).length

  async function toggle(id: number, index: number, title: string, next: boolean) {
    setBusy(id)
    try {
      await setMission(g.slug, id, next)
      if (next) {
        const got = award(MISSION_XP, `Mission: ${title}`, `mission:${g.slug}:${index}`)
        toast(got ? `Mission done. +${got} XP` : 'Mission done.')
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : 'That change could not be saved.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="missionstab">
      <section aria-labelledby="box-missions">
        <div className="tabhead">
          <h2 id="box-missions" className="tabhead__title">Box missions</h2>
          <p className="tabhead__text">{done} of {city.missions.length} done · {mode === 'server' ? 'saved to your account' : 'saved in this browser'} · {MISSION_XP} XP each the first time</p>
        </div>
        <ul className="missions">
          {city.missions.map((m, i) => (
            <li key={m.id}>
              <button type="button" className={`mission${m.done ? ' is-done' : ''}`} aria-pressed={m.done} disabled={busy === m.id} onClick={() => void toggle(m.id, i, m.title, !m.done)}>
                <span className="mission__check" aria-hidden="true">{m.done && <IconCheck className="dicon" />}</span>
                <span className="mission__text">
                  <b>{m.title}</b>
                  <span>{m.detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="goals">
        <div className="tabhead">
          <h2 id="goals" className="tabhead__title">Explorer goals</h2>
          <p className="tabhead__text">These fill in on their own as you use the guide.</p>
        </div>
        <ul className="goals">
          {goals.map((goal) => {
            const ok = goal.have >= goal.need
            return (
              <li key={goal.id} className={`goal${ok ? ' is-done' : ''}`}>
                <span className="goal__icon" aria-hidden="true">{ok ? <IconCheck className="dicon" /> : `${Math.min(goal.have, goal.need)}/${goal.need}`}</span>
                <span className="goal__body">
                  <b>{goal.title}</b>
                  <Bar value={goal.have / goal.need} label={`${goal.title}: ${Math.min(goal.have, goal.need)} of ${goal.need}`} />
                </span>
                <span className="tag">{ok ? 'Done' : `+${goal.xp} XP`}</span>
                {!ok && GOAL_TAB[goal.id] && (
                  <button type="button" className="btn btn--sm btn--quiet goal__go" onClick={() => onGo(GOAL_TAB[goal.id])}>{GOAL_CTA[goal.id]}</button>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
