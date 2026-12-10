import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './index'
import { H, W, blip, rand, roundRect, useCanvasLoop } from './engine'
import './games.css'

/** Catch falling Chicago treats in a pizza pan; dodge the parking tickets. 40-second rounds, 3 lives. */
const ROUND = 40
type Kind = 'pizza' | 'hotdog' | 'popcorn' | 'ticket'
type Drop = { x: number; y: number; vy: number; spin: number; kind: Kind }
type Pop = { x: number; y: number; text: string; life: number; color: string }
const POINTS: Record<Kind, number> = { pizza: 3, hotdog: 2, popcorn: 1, ticket: 0 }
const EMOJI: Record<Kind, string> = { pizza: '🍕', hotdog: '🌭', popcorn: '🍿', ticket: '🎫' }

export default function DeepDishDrop({ onFinish, onExit }: GameProps) {
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready')
  const [hud, setHud] = useState({ score: 0, lives: 3, time: ROUND, combo: 0 })
  const s = useRef({
    px: W / 2, target: W / 2, keys: { l: false, r: false }, drops: [] as Drop[], pops: [] as Pop[],
    spawn: 0, score: 0, lives: 3, time: ROUND, combo: 0, phase: 'ready' as 'ready' | 'play' | 'over', squash: 0,
  })

  const start = () => { s.current.phase = 'play'; setPhase('play') }
  const end = () => {
    const g = s.current
    if (g.phase !== 'play') return
    g.phase = 'over'
    setPhase('over')
    blip(220, 0.3, 'triangle', 0.06)
    window.setTimeout(() => onFinish(g.score, Math.min(120, 10 + Math.round(g.score * 1.5))), 1300)
  }

  useEffect(() => {
    const set = (v: boolean) => (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') s.current.keys.l = v
      if (e.code === 'ArrowRight' || e.code === 'KeyD') s.current.keys.r = v
      if (v && e.code === 'Escape') onExit()
      if (v && (e.code === 'Space' || e.code === 'Enter') && s.current.phase === 'ready') start()
    }
    const down = set(true), up = set(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [onExit])

  const canvas = useCanvasLoop((ctx, dt, t) => {
    const g = s.current
    if (g.keys.l) g.target -= 620 * dt
    if (g.keys.r) g.target += 620 * dt
    g.target = Math.max(60, Math.min(W - 60, g.target))
    g.px += (g.target - g.px) * Math.min(1, dt * 16)
    g.squash = Math.max(0, g.squash - dt * 4)

    if (g.phase === 'play') {
      g.time -= dt
      const pace = 1 - g.time / ROUND // 0 → 1 over the round
      g.spawn -= dt
      if (g.spawn <= 0) {
        g.spawn = rand(0.35, 0.75) - pace * 0.2
        const r = Math.random()
        const kind: Kind = r < 0.22 + pace * 0.12 ? 'ticket' : r < 0.5 ? 'pizza' : r < 0.75 ? 'hotdog' : 'popcorn'
        g.drops.push({ x: rand(40, W - 40), y: -30, vy: rand(170, 230) + pace * 170, spin: rand(-3, 3), kind })
      }
      for (const d of g.drops) {
        d.y += d.vy * dt
        if (d.y > H - 92 && d.y < H - 58 && Math.abs(d.x - g.px) < 62) {
          d.y = H + 999
          if (d.kind === 'ticket') {
            g.lives--; g.combo = 0
            g.pops.push({ x: d.x, y: H - 110, text: '-1 ♥', life: 1, color: '#ff8a7a' })
            blip(160, 0.2, 'sawtooth', 0.05)
            if (g.lives <= 0) end()
          } else {
            g.combo++
            const pts = POINTS[d.kind] * (g.combo >= 5 ? 2 : 1)
            g.score += pts
            g.squash = 1
            g.pops.push({ x: d.x, y: H - 110, text: `+${pts}${g.combo >= 5 ? ' ×2' : ''}`, life: 1, color: '#ffd89a' })
            blip(500 + Math.min(g.combo, 10) * 60, 0.06, 'square')
          }
        } else if (d.y > H && d.y < H + 500 && d.kind !== 'ticket') {
          g.combo = 0
          d.y = H + 999
        }
      }
      g.drops = g.drops.filter((d) => d.y < H + 40)
      if (g.time <= 0) { g.time = 0; end() }
      setHud((h) => (h.score === g.score && h.lives === g.lives && Math.ceil(h.time) === Math.ceil(g.time) && h.combo === g.combo ? h : { score: g.score, lives: g.lives, time: g.time, combo: g.combo }))
    }
    for (const p of g.pops) { p.y -= 60 * dt; p.life -= dt * 1.3 }
    g.pops = g.pops.filter((p) => p.life > 0)

    // ---- draw: Chicago lakefront at golden hour
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#7fb6e8')
    sky.addColorStop(0.6, '#f6d3a8')
    sky.addColorStop(1, '#f3e9d7')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    // skyline: Willis-ish tower, Hancock-ish with antennas
    ctx.fillStyle = 'rgba(40,55,90,.35)'
    const sk = [[30, 140], [90, 210], [150, 170], [200, 320], [260, 230], [330, 190], [400, 280], [470, 160], [530, 240], [600, 300], [660, 180], [720, 220]]
    for (const [x, h] of sk) ctx.fillRect(x, H - 120 - h, 52, h)
    ctx.fillRect(222, H - 470, 4, 30); ctx.fillRect(232, H - 470, 4, 30)
    ctx.fillRect(618, H - 450, 3, 30); ctx.fillRect(630, H - 450, 3, 30)
    // the Bean
    const bean = ctx.createLinearGradient(330, H - 150, 470, H - 90)
    bean.addColorStop(0, '#e6eef7'); bean.addColorStop(0.5, '#8a9bb3'); bean.addColorStop(1, '#f5f8fb')
    ctx.fillStyle = bean
    ctx.beginPath(); ctx.ellipse(400, H - 112, 80, 34, 0, Math.PI, 0); ctx.fill()
    // lake & ground
    ctx.fillStyle = '#2f6fa8'
    ctx.fillRect(0, H - 120, W, 20)
    ctx.fillStyle = '#e9dcc4'
    ctx.fillRect(0, H - 100, W, 100)
    ctx.fillStyle = 'rgba(27,22,18,.08)'
    for (let x = 0; x < W; x += 40) ctx.fillRect(x, H - 100, 2, 100)

    // drops
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '38px system-ui, "Apple Color Emoji", "Segoe UI Emoji"'
    for (const d of g.drops) {
      ctx.save()
      ctx.translate(d.x, d.y)
      ctx.rotate(d.kind === 'ticket' ? Math.sin(t * 6 + d.x) * 0.4 : t * d.spin)
      if (d.kind === 'ticket') { ctx.shadowColor = 'rgba(232,62,24,.8)'; ctx.shadowBlur = 16 }
      ctx.fillText(EMOJI[d.kind], 0, 0)
      ctx.restore()
    }

    // pan
    const sq = g.squash
    ctx.save()
    ctx.translate(g.px, H - 70)
    ctx.scale(1 + sq * 0.12, 1 - sq * 0.12)
    ctx.fillStyle = 'rgba(0,0,0,.15)'
    ctx.beginPath(); ctx.ellipse(0, 34, 70, 9, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#3b332c'
    roundRect(ctx, 56, -2, 48, 10, 5); ctx.fill()
    const pan = ctx.createLinearGradient(0, -14, 0, 18)
    pan.addColorStop(0, '#6b625a'); pan.addColorStop(1, '#2a241f')
    ctx.fillStyle = pan
    roundRect(ctx, -64, -10, 128, 28, 12); ctx.fill()
    ctx.fillStyle = '#e8b55a'
    roundRect(ctx, -56, -14, 112, 10, 5); ctx.fill()
    ctx.fillStyle = '#c93412'
    for (let i = -44; i <= 44; i += 22) { ctx.beginPath(); ctx.arc(i, -10, 5, 0, Math.PI * 2); ctx.fill() }
    ctx.restore()

    // popups
    ctx.font = 'bold 22px Manrope, system-ui'
    for (const p of g.pops) {
      ctx.globalAlpha = Math.max(0, p.life)
      ctx.fillStyle = p.color
      ctx.strokeStyle = '#17130f'
      ctx.lineWidth = 4
      ctx.strokeText(p.text, p.x, p.y)
      ctx.fillText(p.text, p.x, p.y)
    }
    ctx.globalAlpha = 1
  })

  return (
    <div
      className="game"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        s.current.target = ((e.clientX - r.left) / r.width) * W
      }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return
        const r = e.currentTarget.getBoundingClientRect()
        s.current.target = ((e.clientX - r.left) / r.width) * W
        if (s.current.phase === 'ready') start()
      }}
    >
      <canvas ref={canvas} className="game__canvas" aria-label="Deep Dish Drop game. Move with arrow keys or mouse." />
      <div className="game__hud">
        <span className="game__score">{hud.score}</span>
        <span className="game__lives" aria-label={`${hud.lives} lives`}>{'♥'.repeat(Math.max(0, hud.lives))}<span className="game__lives-lost">{'♥'.repeat(3 - Math.max(0, hud.lives))}</span></span>
        <span className="game__timer">{Math.ceil(hud.time)}s</span>
        {hud.combo >= 5 && <span className="game__combo">Combo ×2</span>}
      </div>
      {phase === 'ready' && (
        <div className="game__overlay">
          <div className="game__card">
            <div className="game__emoji" aria-hidden>🍕</div>
            <h3>Deep Dish Drop</h3>
            <p>Catch Chicago’s finest in your pan. Five in a row doubles points. Dodge the parking tickets 🎫.</p>
            <p className="game__keys"><kbd>←</kbd> <kbd>→</kbd> or move your mouse</p>
            <button type="button" className="game__btn" onClick={start}>Fire up the oven</button>
          </div>
        </div>
      )}
      {phase === 'over' && (
        <div className="game__overlay game__overlay--soft">
          <div className="game__card game__card--pop">
            <h3>{hud.lives <= 0 ? 'Towed!' : 'Time’s up!'}</h3>
            <p>{hud.score} points of deep dish</p>
          </div>
        </div>
      )}
    </div>
  )
}
