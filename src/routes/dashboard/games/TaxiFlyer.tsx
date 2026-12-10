import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './index'
import { H, W, blip, rand, roundRect, useCanvasLoop } from './engine'
import './games.css'

/** Flappy-style: keep a flying NYC taxi between skyscrapers. */
const GRAV = 1500
const FLAP = -460
const SPEED0 = 210
const GAP0 = 175
const TOWER_W = 86

type Tower = { x: number; gapY: number; gap: number; passed: boolean; hue: number; seed: number }
type Puff = { x: number; y: number; r: number; life: number }

export default function TaxiFlyer({ onFinish, onExit }: GameProps) {
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready')
  const [score, setScore] = useState(0)
  const best = Number(localStorage.getItem('marlowby:best:taxi') ?? 0)
  const s = useRef({
    y: H / 2, vy: 0, towers: [] as Tower[], puffs: [] as Puff[], dist: 0, score: 0,
    phase: 'ready' as 'ready' | 'play' | 'over', shake: 0, deadAt: 0,
    far: Array.from({ length: 22 }, (_, i) => ({ x: i * 42, h: rand(90, 220), w: rand(30, 48) })),
    mid: Array.from({ length: 14 }, (_, i) => ({ x: i * 70, h: rand(140, 290), w: rand(50, 72), spire: Math.random() < 0.2 })),
    stars: Array.from({ length: 60 }, () => ({ x: rand(0, W), y: rand(0, H * 0.55), t: rand(0, 6) })),
  })

  const flap = () => {
    const g = s.current
    if (g.phase === 'over') return
    if (g.phase === 'ready') { g.phase = 'play'; setPhase('play') }
    g.vy = FLAP
    g.puffs.push({ x: 175, y: g.y + 12, r: 6, life: 1 })
    blip(520, 0.06, 'triangle')
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); flap() }
      if (e.code === 'Escape') onExit()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onExit])

  const crash = () => {
    const g = s.current
    if (g.phase !== 'play') return
    g.phase = 'over'
    g.shake = 14
    g.deadAt = performance.now()
    setPhase('over')
    blip(140, 0.35, 'sawtooth', 0.06)
    if (g.score > best) localStorage.setItem('marlowby:best:taxi', String(g.score))
    const xp = Math.min(150, 10 + g.score * 6)
    window.setTimeout(() => onFinish(g.score, xp), 1300)
  }

  const canvas = useCanvasLoop((ctx, dt, t) => {
    const g = s.current
    const speed = SPEED0 + Math.min(140, g.score * 6)
    const moving = g.phase !== 'over'

    // ---- update
    if (g.phase === 'play') {
      g.vy += GRAV * dt
      g.y += g.vy * dt
      g.dist += speed * dt
      const lastX = g.towers.length ? g.towers[g.towers.length - 1].x : -Infinity
      if (lastX < W - 270) {
        const gap = Math.max(128, GAP0 - g.score * 2.2)
        g.towers.push({ x: W + 20, gap, gapY: rand(70 + gap / 2, H - 80 - gap / 2), passed: false, hue: Math.floor(rand(0, 4)), seed: Math.random() })
      }
      for (const tw of g.towers) {
        tw.x -= speed * dt
        if (!tw.passed && tw.x + TOWER_W < 150) {
          tw.passed = true
          g.score++
          setScore(g.score)
          blip(880, 0.07, 'square')
        }
        // collision: taxi box ~ (150..206, y-14..y+14)
        if (tw.x < 204 && tw.x + TOWER_W > 152) {
          if (g.y - 13 < tw.gapY - tw.gap / 2 || g.y + 13 > tw.gapY + tw.gap / 2) crash()
        }
      }
      g.towers = g.towers.filter((tw) => tw.x > -TOWER_W - 10)
      if (g.y > H - 42 || g.y < 8) crash()
    } else if (g.phase === 'ready') {
      g.y = H / 2 + Math.sin(t * 3) * 10
    } else {
      g.vy += GRAV * dt
      g.y = Math.min(H - 40, g.y + g.vy * dt)
    }
    for (const p of g.puffs) { p.x -= (moving ? speed : 0) * dt + 30 * dt; p.r += 26 * dt; p.life -= dt * 1.6 }
    g.puffs = g.puffs.filter((p) => p.life > 0)
    g.shake = Math.max(0, g.shake - 40 * dt)

    // ---- draw
    ctx.save()
    if (g.shake) ctx.translate(rand(-g.shake, g.shake), rand(-g.shake, g.shake))
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#120d2b')
    sky.addColorStop(0.55, '#3a1f4d')
    sky.addColorStop(1, '#e8664e')
    ctx.fillStyle = sky
    ctx.fillRect(-20, -20, W + 40, H + 40)
    for (const st of g.stars) {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + st.t)
      ctx.fillStyle = '#fff6dd'
      ctx.fillRect(st.x, st.y, 2, 2)
    }
    ctx.globalAlpha = 1
    // moon
    ctx.fillStyle = '#ffe9b8'
    ctx.shadowColor = '#ffd89a'
    ctx.shadowBlur = 40
    ctx.beginPath(); ctx.arc(640, 90, 34, 0, Math.PI * 2); ctx.fill()
    ctx.shadowBlur = 0

    const drift = moving ? speed * dt : 0
    // far skyline
    ctx.fillStyle = '#2a1840'
    for (const b of g.far) {
      b.x -= drift * 0.15
      if (b.x < -60) b.x += 22 * 42
      ctx.fillRect(b.x, H - 40 - b.h, b.w, b.h)
    }
    // mid skyline with lit windows
    for (const b of g.mid) {
      b.x -= drift * 0.4
      if (b.x < -90) b.x += 14 * 70
      const top = H - 40 - b.h
      ctx.fillStyle = '#1d1230'
      ctx.fillRect(b.x, top, b.w, b.h)
      if (b.spire) {
        ctx.beginPath(); ctx.moveTo(b.x + b.w / 2 - 8, top); ctx.lineTo(b.x + b.w / 2, top - 46); ctx.lineTo(b.x + b.w / 2 + 8, top); ctx.fill()
      }
      ctx.fillStyle = 'rgba(255,216,154,.35)'
      for (let wy = top + 10; wy < H - 50; wy += 16) for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 12) {
        if ((Math.floor(wx * 7 + wy * 3) % 5) === 0) ctx.fillRect(wx, wy, 5, 7)
      }
    }

    // towers (obstacles)
    const palettes = [['#e8664e', '#b8432e'], ['#c9b48a', '#9c7040'], ['#6b7fd6', '#3d4fa8'], ['#e9c484', '#b98a55']]
    for (const tw of g.towers) {
      const [face, side] = palettes[tw.hue]
      const topH = tw.gapY - tw.gap / 2
      const botY = tw.gapY + tw.gap / 2
      drawTower(ctx, tw.x, 0, topH, face, side, tw.seed, true)
      drawTower(ctx, tw.x, botY, H - botY, face, side, tw.seed + 0.5, false)
    }

    // street
    ctx.fillStyle = '#17130f'
    ctx.fillRect(-20, H - 40, W + 40, 60)
    ctx.fillStyle = '#f3e9d7'
    const off = (g.dist * 1) % 60
    for (let x = -off; x < W; x += 60) ctx.fillRect(x, H - 22, 30, 4)

    // exhaust puffs
    for (const p of g.puffs) {
      ctx.globalAlpha = p.life * 0.5
      ctx.fillStyle = '#f3e9d7'
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1

    // taxi
    const tilt = Math.max(-0.45, Math.min(0.9, g.vy / 700))
    drawTaxi(ctx, 178, g.y, tilt, t)
    ctx.restore()
  })

  return (
    <div className="game" onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; flap() }}>
      <canvas ref={canvas} className="game__canvas" aria-label="Taxi Flyer game. Press space or tap to fly." />
      <div className="game__hud">
        <span className="game__score">{score}</span>
        <span className="game__best">Best {Math.max(best, score)}</span>
      </div>
      {phase === 'ready' && (
        <div className="game__overlay">
          <div className="game__card">
            <div className="game__emoji" aria-hidden>🚕</div>
            <h3>Taxi Flyer</h3>
            <p>Your cab just learned to fly. Thread it between Manhattan towers.</p>
            <p className="game__keys"><kbd>Space</kbd> / tap to lift</p>
            <button type="button" className="game__btn" onClick={flap}>Start driving</button>
          </div>
        </div>
      )}
      {phase === 'over' && (
        <div className="game__overlay game__overlay--soft">
          <div className="game__card game__card--pop">
            <h3>Fender bender!</h3>
            <p>{score} {score === 1 ? 'block' : 'blocks'} cleared</p>
          </div>
        </div>
      )}
    </div>
  )
}

function drawTower(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, face: string, side: string, seed: number, top: boolean) {
  if (h <= 0) return
  ctx.fillStyle = side
  ctx.fillRect(x + TOWER_W - 14, y, 14, h)
  ctx.fillStyle = face
  ctx.fillRect(x, y, TOWER_W - 14, h)
  // cornice / roof cap at the gap edge
  ctx.fillStyle = '#17130f'
  const capY = top ? y + h - 10 : y
  roundRect(ctx, x - 5, capY, TOWER_W + 10, 10, 3)
  ctx.fill()
  if (!top) {
    // water tower on the roof of bottom buildings
    if (seed % 1 > 0.55 && h > 60) {
      ctx.fillStyle = '#7d5730'
      ctx.fillRect(x + 20, y - 24, 22, 18)
      ctx.beginPath(); ctx.moveTo(x + 18, y - 24); ctx.lineTo(x + 31, y - 34); ctx.lineTo(x + 44, y - 24); ctx.fill()
      ctx.fillRect(x + 22, y - 6, 3, 6); ctx.fillRect(x + 37, y - 6, 3, 6)
    }
  }
  // windows
  for (let wy = (top ? y + h - 26 : y + 16); top ? wy > y : wy < y + h; wy += top ? -18 : 18) {
    for (let col = 0; col < 3; col++) {
      const lit = Math.sin(seed * 999 + wy * 0.37 + col * 2.1) > -0.2
      ctx.fillStyle = lit ? '#ffd89a' : 'rgba(23,19,15,.45)'
      ctx.fillRect(x + 9 + col * 20, wy, 11, 9)
    }
  }
}

function drawTaxi(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, t: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  // glow
  ctx.shadowColor = 'rgba(255,216,154,.7)'
  ctx.shadowBlur = 18
  // body
  ctx.fillStyle = '#ffc928'
  roundRect(ctx, -30, -10, 60, 20, 7); ctx.fill()
  ctx.shadowBlur = 0
  // cabin
  roundRect(ctx, -16, -24, 32, 16, 6); ctx.fill()
  ctx.fillStyle = '#9fd3ff'
  roundRect(ctx, -12, -21, 11, 11, 3); ctx.fill()
  roundRect(ctx, 2, -21, 11, 11, 3); ctx.fill()
  // checker stripe
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#17130f' : '#ffe58a'
    ctx.fillRect(-28 + i * 7, -2, 7, 4)
  }
  // roof sign
  ctx.fillStyle = '#fff'
  roundRect(ctx, -8, -31, 16, 7, 2); ctx.fill()
  ctx.fillStyle = '#e8664e'
  ctx.font = 'bold 6px system-ui'
  ctx.textAlign = 'center'
  ctx.fillText('TAXI', 0, -25.5)
  // headlight beam
  const beam = ctx.createLinearGradient(30, 0, 110, 0)
  beam.addColorStop(0, 'rgba(255,240,180,.55)')
  beam.addColorStop(1, 'rgba(255,240,180,0)')
  ctx.fillStyle = beam
  ctx.beginPath(); ctx.moveTo(29, -2); ctx.lineTo(110, -22); ctx.lineTo(110, 22); ctx.closePath(); ctx.fill()
  // wheels (spinning)
  for (const wx of [-17, 17]) {
    ctx.fillStyle = '#17130f'
    ctx.beginPath(); ctx.arc(wx, 11, 7, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#d8ccb7'
    ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(wx + Math.cos(t * 20) * 4, 11 + Math.sin(t * 20) * 4); ctx.lineTo(wx - Math.cos(t * 20) * 4, 11 - Math.sin(t * 20) * 4); ctx.stroke()
  }
  ctx.restore()
}
