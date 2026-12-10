import { lazy, Suspense, useRef, useState, type ComponentType } from 'react'
import { GAMES, type GameMeta, type GameProps } from '../games'
import { addXp } from '../xp'
import { IconBolt, IconCheck } from '../../../components/Icons'
import { Modal, SectionHead } from '../ui'
import { useDash } from '../ctx'

const cache = new Map<string, ComponentType<GameProps>>()
const lazyGame = (g: GameMeta) => {
  let c = cache.get(g.id)
  if (!c) { c = lazy(g.load) as unknown as ComponentType<GameProps>; cache.set(g.id, c) }
  return c
}

const MISSIONS = [
  { id: 'm1', title: 'Find a local landmark from your guide', xp: 50, done: true },
  { id: 'm2', title: 'Cook or taste one item from this month’s box', xp: 40, done: false },
  { id: 'm3', title: 'Answer the daily city question three days in a row', xp: 30, done: false },
  { id: 'm4', title: 'Share a favorite find with a friend', xp: 25, done: false },
]

function Player({ game, onClose }: { game: GameMeta; onClose: () => void }) {
  const { toast } = useDash()
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ score: number; xp: number } | null>(null)
  const Game = lazyGame(game)
  // award only once per run, even if the game calls onFinish twice
  const awarded = useRef(-1)
  const finish = (score: number, xp: number) => {
    if (awarded.current === run) return
    awarded.current = run
    addXp(xp)
    setResult({ score, xp })
    toast(`+${xp} XP from ${game.title}`)
  }
  return (
    <Modal onClose={onClose} title={game.title} dark hideTitle className="gmodal">
      {result ? (
        <div className="gresult" style={{ ['--game' as string]: game.accent }}>
          <p className="dcard__eyebrow">{game.title}</p>
          <h3>Nice run!</h3>
          <p className="gresult__score"><strong>{result.score}</strong><span>score</span></p>
          <p className="gresult__xp"><IconBolt className="dicon" /> +{result.xp} XP</p>
          <div className="gresult__actions">
            <button type="button" className="dbtn dbtn--red" data-autofocus onClick={() => { setResult(null); setRun((r) => r + 1) }}>Play again</button>
            <button type="button" className="dbtn dbtn--glass" onClick={onClose}>Back</button>
          </div>
        </div>
      ) : (
        <div className="gmodal__stage">
          <Suspense fallback={<p className="gmodal__loading" role="status">Loading {game.title}…</p>}>
            <Game key={run} onFinish={finish} onExit={onClose} />
          </Suspense>
        </div>
      )}
    </Modal>
  )
}

export default function Challenges() {
  const [playing, setPlaying] = useState<GameMeta | null>(null)
  const [missions, setMissions] = useState(MISSIONS)
  return (
    <div className="dsec">
      <SectionHead eyebrow="Play to earn XP" title="City challenges" text="Quick games built around the cities in your boxes. Finish one to earn XP and level up." />
      {GAMES.length === 0 ? (
        <div className="dcard gempty"><span aria-hidden="true">🎮</span><h3>Games loading soon</h3><p className="dcard__text">New city challenges are on their way. Check back shortly.</p></div>
      ) : (
        <ul className="ggrid">
          {GAMES.map((g) => (
            <li key={g.id}>
              <article className="gcard" style={{ ['--game' as string]: g.accent }}>
                <span className="gcard__city">{g.city}</span>
                <h3>{g.title}</h3>
                <p>{g.tagline}</p>
                <div className="gcard__foot">
                  <span className="gcard__xp"><IconBolt className="dicon" /> Up to {g.maxXp} XP</span>
                  <button type="button" className="dbtn dbtn--paper" onClick={() => setPlaying(g)}>Play<span className="visually-hidden"> {g.title}</span></button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <section className="dcard" aria-labelledby="missions-title">
        <h2 className="dcard__title" id="missions-title">Weekly missions</h2>
        <p className="dcard__text">Sample missions. Tick one off when you have done it.</p>
        <ul className="dmissions">
          {missions.map((m) => (
            <li key={m.id}>
              <button type="button" className={`dmission${m.done ? ' is-done' : ''}`} aria-pressed={m.done} onClick={() => setMissions((ms) => ms.map((x) => x.id === m.id ? { ...x, done: !x.done } : x))}>
                <span className="dmission__check" aria-hidden="true">{m.done && <IconCheck className="dicon" />}</span>
                <span className="dmission__title">{m.title}</span>
                <span className="dtag">{m.xp} XP</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {playing && <Player game={playing} onClose={() => setPlaying(null)} />}
    </div>
  )
}
