import { useMemo, useRef, useState } from 'react'
import { IconCheck, IconClose } from '../../../../components/Icons'
import type { CityState } from '../../collection'
import { useDash } from '../../ctx'
import { award, update, useStore } from '../../store'
import { shuffled } from '../../ui'

const PER_ANSWER = 10

/** Five questions, one at a time. XP is paid only for beating your best, so replaying can’t farm it. */
export default function QuizTab({ city, onMap }: { city: CityState; onMap: () => void }) {
  const g = city.guide
  const s = useStore()
  const { toast } = useDash()
  const best = s.quiz[g.slug] ?? 0
  const [run, setRun] = useState(0)
  const [phase, setPhase] = useState<'intro' | 'ask' | 'done'>('intro')
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [earned, setEarned] = useState(0)
  const nextBtn = useRef<HTMLButtonElement>(null)
  const optionsRef = useRef<HTMLUListElement>(null)
  const orders = useMemo(() => g.quiz.map((q) => shuffled(q.options.map((_, k) => k))), [g, run]) // eslint-disable-line react-hooks/exhaustive-deps
  const q = g.quiz[i]

  function start() {
    setRun((r) => r + 1)
    setI(0)
    setScore(0)
    setPicked(null)
    setEarned(0)
    setPhase('ask')
    requestAnimationFrame(() => optionsRef.current?.querySelector('button')?.focus())
  }
  function choose(k: number) {
    if (picked !== null) return
    setPicked(k)
    if (k === q.answer) setScore((n) => n + 1)
    requestAnimationFrame(() => nextBtn.current?.focus())
  }
  function next() {
    if (i + 1 < g.quiz.length) {
      setI(i + 1)
      setPicked(null)
      requestAnimationFrame(() => optionsRef.current?.querySelector('button')?.focus())
      return
    }
    const prev = s.quiz[g.slug] ?? 0
    if (score > prev) update((d) => { d.quiz[g.slug] = score })
    const got = score > prev ? award((score - prev) * PER_ANSWER, `${g.name} quiz`) : 0
    setEarned(got)
    if (got) toast(`New best on the ${g.name} quiz. +${got} XP`)
    setPhase('done')
  }

  if (phase === 'intro') {
    return (
      <div className="quiz quiz--intro">
        <div className="tabhead">
          <h2 className="tabhead__title">How well do you know {g.name}?</h2>
          <p className="tabhead__text">{g.quiz.length} questions · {PER_ANSWER} XP for each right answer past your best{best ? ` · your best is ${best} of ${g.quiz.length}` : ''}</p>
        </div>
        <button type="button" className="btn btn--forest" onClick={start}>{best ? 'Play again' : 'Start the quiz'}</button>
      </div>
    )
  }

  if (phase === 'done') {
    const perfect = score === g.quiz.length
    return (
      <div className="quiz quiz--done">
        <p className="quiz__big" aria-hidden="true">{score}<span>/{g.quiz.length}</span></p>
        <h2 className="tabhead__title">{perfect ? 'A perfect score.' : score >= 4 ? 'You know this city.' : score >= 2 ? 'Getting there.' : 'A fresh start.'}</h2>
        <p className="tabhead__text">
          You got {score} of {g.quiz.length} right. {earned ? `That’s a new best: +${earned} XP.` : best > score ? `Your best is still ${best}.` : 'No new XP this time.'}
        </p>
        <div className="quiz__actions">
          <button type="button" className="btn btn--forest" onClick={start}>Try again</button>
          <button type="button" className="btn btn--ghost" onClick={onMap}>Explore the map</button>
        </div>
      </div>
    )
  }

  const right = picked !== null && picked === q.answer
  return (
    <div className="quiz">
      <div className="quiz__top">
        <p className="quiz__count">Question {i + 1} of {g.quiz.length}</p>
        <ol className="quiz__dots" aria-hidden="true">
          {g.quiz.map((_, k) => <li key={k} className={k < i ? 'is-past' : k === i ? 'is-now' : ''} />)}
        </ol>
        <p className="quiz__score">{score} right</p>
      </div>
      <h2 className="quiz__q">{q.q}</h2>
      <ul className="quiz__options" ref={optionsRef}>
        {orders[i].map((k) => {
          const isAnswer = picked !== null && k === q.answer
          const isWrong = picked === k && k !== q.answer
          return (
            <li key={k}>
              <button type="button" className={`option option--lg${isAnswer ? ' is-right' : ''}${isWrong ? ' is-wrong' : ''}`} disabled={picked !== null} aria-pressed={picked === k} onClick={() => choose(k)}>
                <span>{q.options[k]}</span>
                {isAnswer && <IconCheck className="dicon" />}
                {isWrong && <IconClose className="dicon" />}
              </button>
            </li>
          )
        })}
      </ul>
      <div className="quiz__why" aria-live="polite">
        {picked !== null && (
          <>
            <p><b>{right ? 'Right.' : `Not quite. The answer is “${q.options[q.answer]}.”`}</b> {q.why}</p>
            <button ref={nextBtn} type="button" className="btn btn--forest" onClick={next}>{i + 1 < g.quiz.length ? 'Next question' : 'See your score'}</button>
          </>
        )}
      </div>
    </div>
  )
}
