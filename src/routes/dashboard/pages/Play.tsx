import { lazy, Suspense, useRef, useState, type ComponentType } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePageTitle } from '../../../components/page/usePageTitle'
import { IconBolt, IconCheck } from '../../../components/Icons'
import { GAMES, gameById, type GameMeta, type GameProps } from '../games'
import { useDash } from '../ctx'
import { dayNumber } from '../data'
import { award, dayKey, getStore, setBest, update, useStore } from '../store'
import { IconTrophy, Modal, PageHead } from '../ui'

const DAILY_BONUS = 50
const cache = new Map<string, ComponentType<GameProps>>()
const lazyGame = (g: GameMeta) => {
  let c = cache.get(g.id)
  if (!c) {
    c = lazy(g.load) as unknown as ComponentType<GameProps>
    cache.set(g.id, c)
  }
  return c
}

export const todaysGame = () => GAMES[dayNumber() % GAMES.length]

type Result = { score: number; xp: number; prev: number; record: boolean; bonus: number }

function Player({ game, onClose }: { game: GameMeta; onClose: () => void }) {
  const { toast } = useDash()
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const Game = lazyGame(game)
  const paid = useRef(-1)

  const finish = (score: number, xp: number) => {
    if (paid.current === run) return // a game may report twice; pay once per run
    paid.current = run
    const { prev, record } = setBest(game.id, score)
    const got = award(Math.min(game.maxXp, xp), `${game.title}: ${score.toLocaleString()} ${game.unit}`)
    let bonus = 0
    const today = dayKey()
    if (todaysGame().id === game.id && score >= game.goal && !getStore().played[today]) {
      update((d) => { d.played[today] = true })
      bonus = award(DAILY_BONUS, `Daily challenge: ${game.title}`, `played:${today}`)
    }
    setResult({ score, xp: got, prev, record, bonus })
    if (got + bonus) toast(`+${got + bonus} XP from ${game.title}`)
  }

  const again = () => {
    setResult(null)
    setRun((r) => r + 1)
  }

  return (
    <Modal onClose={onClose} title={game.title} dark hideTitle wide className="gmodal">
      <div className="gmodal__stage" style={{ ['--game' as string]: game.accent }}>
        <Suspense fallback={<p className="gmodal__loading" role="status">Loading {game.title}…</p>}>
          <Game key={run} onFinish={finish} onExit={onClose} />
        </Suspense>
        {result && (
          <div className="gresult" role="group" aria-label="Results">
            <div className="gresult__card">
              <span className="gresult__emoji" aria-hidden="true">{result.record ? '🏆' : game.emoji}</span>
              <h3 className="gresult__title">{result.record ? 'New best!' : result.score >= game.goal ? 'Great run!' : result.score > 0 ? 'Nice run!' : 'So close to takeoff'}</h3>
              <p className="gresult__score"><strong>{result.score.toLocaleString()}</strong> {game.unit}</p>
              {Math.max(result.prev, result.score) > 0 && (
                <p className="gresult__best"><IconTrophy className="dicon" /> Best {Math.max(result.prev, result.score).toLocaleString()}{result.record && result.prev ? ` · up from ${result.prev.toLocaleString()}` : ''}</p>
              )}
              {result.xp + result.bonus > 0 ? (
                <ul className="gresult__xp">
                  <li><IconBolt className="dicon" /> +{result.xp} XP</li>
                  {result.bonus > 0 && <li><IconCheck className="dicon" /> +{result.bonus} XP daily challenge</li>}
                </ul>
              ) : (
                <p className="gresult__none">Score a point to earn XP. Give it another go.</p>
              )}
              <div className="gresult__actions">
                <button type="button" className="btn btn--mustard" data-autofocus autoFocus onClick={again}>Play again</button>
                <button type="button" className="btn btn--glass" onClick={onClose}>Back to games</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default function PlayPage() {
  usePageTitle('Play')
  const s = useStore()
  const [params, setParams] = useSearchParams()
  const playing = gameById(params.get('game'))
  const daily = todaysGame()
  const doneToday = !!s.played[dayKey()]
  const open = (id: string | null) =>
    setParams((p) => {
      const n = new URLSearchParams(p)
      if (id) n.set('game', id)
      else n.delete('game')
      return n
    }, { preventScrollReset: true })

  return (
    <div className="dpage">
      <PageHead title="Play" meta={`${GAMES.length} games · scores stay on this device`}>Quick games set in the cities. Every run earns XP toward your next level.</PageHead>

      <section className="today dcard dcard--forest" aria-labelledby="daily-title" style={{ ['--game' as string]: daily.accent }}>
        <span className="today__emoji" aria-hidden="true">{daily.emoji}</span>
        <div className="today__text">
          <h2 id="daily-title" className="dcard__title">Today’s challenge: {daily.title}</h2>
          <p>{doneToday ? 'Done for today. A new challenge starts tomorrow.' : `Score ${daily.goal.toLocaleString()} ${daily.unit} or more for a ${DAILY_BONUS} XP bonus.`}</p>
        </div>
        <button type="button" className="btn btn--mustard" onClick={() => open(daily.id)}>{doneToday ? 'Play again' : 'Take it on'}</button>
      </section>

      <ul className="ggrid">
        {GAMES.map((g) => {
          const best = s.best[g.id] ?? 0
          return (
            <li key={g.id}>
              <article className={`gcard gcard--${g.id}`} style={{ ['--game' as string]: g.accent }}>
                <div className="gcard__art" aria-hidden="true">
                  <span className="gcard__emoji">{g.emoji}</span>
                </div>
                <div className="gcard__body">
                  <h2 className="gcard__title">{g.title}</h2>
                  <p className="gcard__meta">{g.city} · up to {g.maxXp} XP a run</p>
                  <p className="gcard__text">{g.tagline}</p>
                  <ul className="gcard__how">{g.how.map((h) => <li key={h}>{h}</li>)}</ul>
                  <div className="gcard__foot">
                    <span className="gcard__best"><IconTrophy className="dicon" />{best ? `Best ${best.toLocaleString()}` : 'No score yet'}</span>
                    <button type="button" className="btn btn--forest" onClick={() => open(g.id)}>Play<span className="visually-hidden"> {g.title}</span></button>
                  </div>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
      {playing && <Player key={playing.id} game={playing} onClose={() => open(null)} />}
    </div>
  )
}
