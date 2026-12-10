import { useXp } from '../xp'
import { IconLock, SectionHead } from '../ui'

const BADGES = [
  { lvl: 1, emoji: '🧭', name: 'First Steps', text: 'You opened your first box.' },
  { lvl: 2, emoji: '🗺️', name: 'Map Reader', text: 'Level 2 explorer.' },
  { lvl: 3, emoji: '🥾', name: 'Trail Starter', text: 'Three levels of curiosity.' },
  { lvl: 4, emoji: '🔥', name: 'Hot Streak', text: 'Keep the flame alive.' },
  { lvl: 5, emoji: '🎒', name: 'Seasoned Traveler', text: 'Halfway to legend.' },
  { lvl: 6, emoji: '🌎', name: 'Globetrotter', text: 'You have been everywhere (almost).' },
  { lvl: 7, emoji: '👑', name: 'Local Legend', text: 'The city knows your name.' },
]

export default function Rewards() {
  const { level, xp } = useXp()
  const got = BADGES.filter((b) => b.lvl <= level).length
  return (
    <div className="dsec">
      <SectionHead eyebrow="Unlock by leveling up" title={`${got} of ${BADGES.length} badges unlocked`} text={`You are Level ${level} with ${xp} XP. Earn XP from challenges to unlock the next badge.`} />
      <ul className="rgrid">
        {BADGES.map((b) => {
          const on = b.lvl <= level
          return (
            <li key={b.name} className={`rbadge${on ? ' is-on' : ''}`}>
              <span className="rbadge__icon" aria-hidden="true">{on ? b.emoji : <IconLock className="dicon" />}</span>
              <strong>{b.name}</strong>
              <p>{on ? b.text : `Unlocks at Level ${b.lvl}`}</p>
              <span className="visually-hidden">{on ? 'Unlocked' : 'Locked'}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
