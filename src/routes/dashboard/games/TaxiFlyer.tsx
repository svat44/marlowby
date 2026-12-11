import { useRef, useState } from 'react'
import type { GameProps } from './index'
import { getStore } from '../store'
import { Fx, H, W, circle, clamp, mix, pick, rand, roundRect, sfx, useAutoPause, useCanvasLoop, useGameKeys } from './engine'
import { Banner, Intro, Live, Paused, Tools } from './GameUI'
import './games.css'

/*
 * Taxi Flyer: a cab that learned to fly, threading between towers and hanging girders.
 * Fares are worth more the longer your streak; power-ups give a shield, slow motion or a fare magnet.
 * Every eight towers you cross into a new neighborhood, and each lap is a little faster.
 */
const GRAV = 1480
const LIFT = -430
const TAXI_X = 170
const GROUND = H - 40
const TOWER_W = 84
const SPACING = 290

type Phase = 'ready' | 'play' | 'paused' | 'over'
type Tower = { x: number; base: number; gapY: number; gap: number; amp: number; ph: number; passed: boolean; seed: number; roof: number }
type Kind = 'fare' | 'shield' | 'slow' | 'magnet'
type Item = { tw: Tower | null; x: number; y: number; off: number; kind: Kind; done: boolean; t: number }

type District = { name: string; skyTop: string; skyLow: string; far: string; mid: string; tower: string; trim: string; window: string; girder: string; ground: string; stars: number; water: number; trees: number; clouds: number }
const DISTRICTS: District[] = [
  { name: 'Midtown', skyTop: '#1d2b47', skyLow: '#d98b52', far: '#47466a', mid: '#2d3149', tower: '#30384a', trim: '#4a566d', window: '#f4cf72', girder: '#a8462e', ground: '#23272a', stars: 0.6, water: 0, trees: 0, clouds: 0 },
  { name: 'Brooklyn', skyTop: '#101829', skyLow: '#3d5275', far: '#26314b', mid: '#1a2238', tower: '#6e3a2c', trim: '#8c4d3a', window: '#f7dc8c', girder: '#8d3b2a', ground: '#1f2224', stars: 1, water: 0, trees: 0, clouds: 0 },
  { name: 'the Harbor', skyTop: '#2f5d6e', skyLow: '#f0c48a', far: '#5a7f88', mid: '#3a5f68', tower: '#2f5a5e', trim: '#417679', window: '#fbe3a3', girder: '#c0623a', ground: '#2b4f5a', stars: 0, water: 1, trees: 0, clouds: 0.7 },
  { name: 'Uptown', skyTop: '#6fa8c0', skyLow: '#f3ead8', far: '#a4bcbc', mid: '#86a199', tower: '#b9a382', trim: '#d1bd98', window: '#56696e', girder: '#9a5a3a', ground: '#4a5a3f', stars: 0, water: 0, trees: 1, clouds: 1 },
]
type Pal = Omit<District, 'name'>

const POWER: Record<Exclude<Kind, 'fare'>, { label: string; color: string; say: string }> = {
  shield: { label: 'Shield', color: '#2f6b4f', say: 'Shield on: one free bump.' },
  slow: { label: 'Slow-mo', color: '#3d6f8a', say: 'Slow motion for five seconds.' },
  magnet: { label: 'Fare magnet', color: '#b5482f', say: 'Fare magnet for eight seconds.' },
}

function makeWorld() {
  return {
    phase: 'ready' as Phase,
    y: H / 2 - 30,
    vy: 0,
    tilt: 0,
    towers: [] as Tower[],
    items: [] as Item[],
    score: 0,
    fares: 0,
    passed: 0,
    streak: 0,
    sincePower: 0,
    shield: false,
    slowT: 0,
    magnetT: 0,
    invulnT: 0,
    dist: 0,
    from: 0,
    to: 0,
    blend: 1,
    district: 0,
    overT: 0,
    finished: false,
    far: Array.from({ length: 26 }, (_, i) => ({ x: i * 40, w: rand(26, 40), h: rand(60, 170) })),
    mid: Array.from({ length: 15 }, (_, i) => ({ x: i * 72, w: rand(46, 64), h: rand(110, 240), roof: Math.floor(rand(0, 3)), seed: Math.floor(rand(1, 99999)) })),
    stars: Array.from({ length: 56 }, () => ({ x: rand(0, W), y: rand(0, H * 0.5), p: rand(0, 6) })),
    clouds: Array.from({ length: 5 }, (_, i) => ({ x: i * 190 + rand(0, 80), y: rand(40, 160), s: rand(0.7, 1.3) })),
    trees: Array.from({ length: 18 }, (_, i) => ({ x: i * 58 + rand(-10, 10), r: rand(16, 26) })),
  }
}
type World = ReturnType<typeof makeWorld>

const palette = (g: World): Pal => {
  const a = DISTRICTS[g.from]
  const b = DISTRICTS[g.to]
  const t = g.blend
  return {
    skyTop: mix(a.skyTop, b.skyTop, t), skyLow: mix(a.skyLow, b.skyLow, t), far: mix(a.far, b.far, t), mid: mix(a.mid, b.mid, t),
    tower: mix(a.tower, b.tower, t), trim: mix(a.trim, b.trim, t), window: mix(a.window, b.window, t), girder: mix(a.girder, b.girder, t),
    ground: mix(a.ground, b.ground, t), stars: a.stars + (b.stars - a.stars) * t, water: a.water + (b.water - a.water) * t,
    trees: a.trees + (b.trees - a.trees) * t, clouds: a.clouds + (b.clouds - a.clouds) * t,
  }
}

export default function TaxiFlyer({ onFinish }: GameProps) {
  const best = getStore().best.taxi ?? 0
  const rootRef = useRef<HTMLDivElement>(null)
  const [g] = useState(makeWorld)
  const [fx] = useState(() => new Fx())
  const [phase, setPhaseState] = useState<Phase>('ready')
  const [score, setScore] = useState(0)
  const [fares, setFares] = useState(0)
  const [district, setDistrict] = useState(DISTRICTS[0].name)
  const [banner, setBanner] = useState<{ text: string; k: number; tone?: 'warn' } | null>(null)
  const [live, setLive] = useState('')

  const setPhase = (p: Phase) => {
    g.phase = p
    setPhaseState(p)
  }
  const announce = (text: string, show = true, tone?: 'warn') => {
    setLive(text)
    if (show) setBanner({ text, k: performance.now(), tone })
  }
  const xpFor = (s: number) => (s > 0 ? Math.min(150, 10 + s * 4) : 0)

  const start = () => {
    if (g.phase !== 'ready') return
    setPhase('play')
    g.vy = LIFT
    sfx.lift()
    announce('Midtown. Lift with Space or a tap.', false)
    rootRef.current?.focus()
  }
  const lift = () => {
    if (g.phase === 'ready') {
      start()
      return
    }
    if (g.phase !== 'play') return
    g.vy = LIFT
    sfx.lift()
    for (let i = 0; i < 3; i++) fx.trail(TAXI_X - 30, g.y + 6, 'rgba(243,234,216,.55)', 7)
  }
  const pause = () => {
    if (g.phase === 'play') setPhase('paused')
  }
  const resume = () => {
    if (g.phase !== 'paused') return
    g.vy = Math.min(g.vy, -120)
    setPhase('play')
    rootRef.current?.focus()
  }
  const finish = () => {
    if (g.finished) return
    g.finished = true
    onFinish(g.score, xpFor(g.score))
  }
  const endRun = () => {
    setPhase('over')
    g.overT = 0.6
    finish()
  }

  useAutoPause(pause)
  useGameKeys((e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      if (!e.repeat) lift()
    } else if (e.code === 'KeyP' || e.key === 'Escape') {
      if (g.phase === 'play') { e.preventDefault(); pause() }
      else if (g.phase === 'paused') { e.preventDefault(); resume() }
    }
  })

  const crash = () => {
    if (g.phase !== 'play') return
    setPhase('over')
    g.overT = 0
    g.vy = -320
    fx.burst(TAXI_X, g.y, '#f2c230', 26, 320, { chip: true })
    fx.burst(TAXI_X, g.y, '#1f2a22', 12, 220, { chip: true })
    fx.kick(14)
    sfx.hit()
    announce(`Crash! ${g.score} points.`, true, 'warn')
  }

  const bump = () => {
    g.shield = false
    g.invulnT = 1.4
    g.vy = -300
    fx.burst(TAXI_X, g.y, '#7cc49a', 18, 260)
    fx.kick(6)
    sfx.shield()
    fx.pop(TAXI_X, g.y - 34, 'Shield saved you', '#bfe3cc', 18)
    announce('Shield used.', false)
  }

  const collect = (it: Item) => {
    it.done = true
    if (it.kind === 'fare') {
      g.streak++
      const pts = Math.min(5, 2 + g.streak)
      g.score += pts
      g.fares++
      setScore(g.score)
      setFares(g.fares)
      fx.pop(it.x, it.y - 24, `+${pts} fare`, '#f6d27a')
      fx.burst(it.x, it.y, '#f2c230', 14, 200)
      sfx.coin()
      return
    }
    const p = POWER[it.kind]
    if (it.kind === 'shield') g.shield = true
    if (it.kind === 'slow') g.slowT = 5
    if (it.kind === 'magnet') g.magnetT = 8
    fx.pop(it.x, it.y - 26, p.label, '#fffaf0', 20)
    fx.burst(it.x, it.y, p.color, 18, 240)
    sfx.power()
    announce(p.say, false)
  }

  const spawnTower = (x: number) => {
    const lap = Math.floor(g.district / 4)
    const gap = Math.max(128, 184 - g.passed * 1.5 - lap * 8)
    const amp = g.to >= 2 || lap > 0 ? rand(12, 26 + lap * 8) : 0
    const lo = 64 + gap / 2 + amp
    const hi = GROUND - 52 - gap / 2 - amp
    const base = rand(lo, Math.max(lo, hi))
    const tw: Tower = { x, base, gapY: base, gap, amp, ph: rand(0, 6), passed: false, seed: Math.floor(rand(1, 99999)), roof: Math.floor(rand(0, 3)) }
    g.towers.push(tw)
    g.sincePower++
    if (g.sincePower >= 6 && Math.random() < 0.5) {
      g.sincePower = 0
      const kind = pick<Kind>(g.shield ? ['slow', 'magnet'] : ['shield', 'slow', 'magnet'])
      g.items.push({ tw, x: 0, y: 0, off: 0, kind, done: false, t: 0 })
    } else if (Math.random() < 0.62) {
      g.items.push({ tw, x: 0, y: 0, off: rand(-gap * 0.26, gap * 0.26), kind: 'fare', done: false, t: rand(0, 6) })
    }
  }

  const enterDistrict = (n: number) => {
    g.district = n
    g.from = g.to
    g.to = n % 4
    g.blend = 0
    const lap = Math.floor(n / 4)
    const name = DISTRICTS[g.to].name
    setDistrict(name)
    sfx.level()
    announce(`Now entering ${name}${lap ? ', a little faster' : ''}`)
  }

  const canvas = useCanvasLoop((ctx, dt, t) => {
    const lap = Math.floor(g.district / 4)
    const worldSpeed = (205 + Math.min(150, g.passed * 3.6) + lap * 30) * (g.slowT > 0 ? 0.58 : 1)
    const playing = g.phase === 'play'
    const frozen = g.phase === 'paused'

    /* ---------- update ---------- */
    if (!frozen) {
      fx.update(dt)
      g.blend = Math.min(1, g.blend + dt / 1.6)
      if (g.phase === 'ready') {
        g.dist += 70 * dt
        g.y = H / 2 - 30 + Math.sin(t * 2.4) * 9
        g.tilt = Math.sin(t * 2.4) * 0.05
      }
    }
    if (playing) {
      g.slowT = Math.max(0, g.slowT - dt)
      g.magnetT = Math.max(0, g.magnetT - dt)
      g.invulnT = Math.max(0, g.invulnT - dt)
      g.vy = Math.min(g.vy + GRAV * dt, 760)
      g.y += g.vy * dt
      g.tilt = clamp(g.vy / 900, -0.45, 0.6)
      g.dist += worldSpeed * dt

      const last = g.towers[g.towers.length - 1]
      if (!last || last.x < W + 20 - SPACING) spawnTower(last ? last.x + SPACING : W + 60)
      for (const tw of g.towers) {
        tw.x -= worldSpeed * dt
        tw.gapY = tw.base + Math.sin(t * 1.3 + tw.ph) * tw.amp
        if (!tw.passed && tw.x + TOWER_W < TAXI_X - 24) {
          tw.passed = true
          g.passed++
          g.score++
          setScore(g.score)
          sfx.point()
          if (Math.floor(g.passed / 8) !== g.district) enterDistrict(Math.floor(g.passed / 8))
        }
        const overlapX = tw.x < TAXI_X + 24 && tw.x + TOWER_W > TAXI_X - 24
        if (g.phase === 'play' && overlapX && g.invulnT <= 0 && (g.y - 11 < tw.gapY - tw.gap / 2 || g.y + 11 > tw.gapY + tw.gap / 2)) {
          if (g.shield) bump()
          else crash()
        }
      }
      g.towers = g.towers.filter((tw) => tw.x > -TOWER_W - 20)

      for (const it of g.items) {
        if (it.done) continue
        it.t += dt
        const pulled = g.magnetT > 0 && it.kind === 'fare' && Math.hypot(it.x - TAXI_X, it.y - g.y) < 190
        if (it.tw && !pulled) {
          it.x = it.tw.x + TOWER_W / 2
          it.y = it.tw.gapY + it.off + Math.sin(it.t * 3) * 4
        } else {
          it.tw = null
          const dx = TAXI_X - it.x
          const dy = g.y - it.y
          const d = Math.hypot(dx, dy) || 1
          it.x += (dx / d) * 520 * dt
          it.y += (dy / d) * 520 * dt
        }
        if (Math.hypot(it.x - TAXI_X, it.y - g.y) < 32) collect(it)
        else if (it.x < TAXI_X - 46) {
          it.done = true
          if (it.kind === 'fare') g.streak = 0
        }
      }
      g.items = g.items.filter((it) => !it.done && it.x > -40)

      if (g.y < 16) {
        g.y = 16
        g.vy = Math.max(g.vy, 0)
      }
      if (g.phase === 'play' && g.y + 12 > GROUND) {
        if (g.shield) bump()
        else if (g.invulnT > 0) {
          g.y = GROUND - 12
          g.vy = LIFT * 0.8
        } else crash()
      }
    } else if (g.phase === 'over') {
      g.overT += dt
      if (g.y + 12 < GROUND) {
        g.vy = Math.min(g.vy + GRAV * dt, 900)
        g.y = Math.min(GROUND - 12, g.y + g.vy * dt)
        g.tilt += dt * 7
      }
      if (g.overT > 1.05) finish()
    }

    /* ---------- draw ---------- */
    const p = palette(g)
    ctx.save()
    fx.begin(ctx)
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND)
    sky.addColorStop(0, p.skyTop)
    sky.addColorStop(1, p.skyLow)
    ctx.fillStyle = sky
    ctx.fillRect(-20, -20, W + 40, GROUND + 20)

    if (p.stars > 0.02) {
      ctx.fillStyle = '#fffaf0'
      for (const s of g.stars) {
        ctx.globalAlpha = p.stars * (0.35 + 0.35 * Math.sin(t * 1.6 + s.p))
        ctx.fillRect(s.x, s.y, 2, 2)
      }
      ctx.globalAlpha = 1
    }
    if (p.clouds > 0.02) {
      ctx.globalAlpha = p.clouds * 0.85
      ctx.fillStyle = '#fffaf0'
      for (const c of g.clouds) {
        const x = (((c.x - g.dist * 0.06) % (W + 260)) + W + 260) % (W + 260) - 130
        ctx.beginPath()
        ctx.ellipse(x, c.y, 48 * c.s, 15 * c.s, 0, 0, Math.PI * 2)
        ctx.ellipse(x + 30 * c.s, c.y - 9 * c.s, 30 * c.s, 15 * c.s, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    // far skyline
    ctx.fillStyle = p.far
    const farSpan = g.far.length * 40
    const farOff = (g.dist * 0.12) % farSpan
    for (const b of g.far) {
      let x = b.x - farOff
      if (x + b.w < 0) x += farSpan
      ctx.fillRect(x, GROUND - 60 - b.h, b.w, b.h + 60)
    }

    // a suspension bridge drifts by in Brooklyn
    const bridgeA = g.to === 1 ? g.blend : g.from === 1 ? 1 - g.blend : 0
    if (bridgeA > 0.02) drawBridge(ctx, g.dist, bridgeA, p.mid, p.skyLow)

    // mid skyline
    const midSpan = g.mid.length * 72
    const midOff = (g.dist * 0.3) % midSpan
    for (const b of g.mid) {
      let x = b.x - midOff
      if (x + b.w < -20) x += midSpan
      const top = GROUND - b.h
      ctx.fillStyle = p.mid
      ctx.fillRect(x, top, b.w, b.h)
      if (b.roof === 1) {
        ctx.fillRect(x + b.w / 2 - 1.5, top - 26, 3, 26)
        ctx.fillRect(x + b.w / 2 - 8, top - 8, 16, 8)
      }
      if (b.roof === 2) {
        ctx.beginPath()
        ctx.moveTo(x, top)
        ctx.lineTo(x + b.w / 2, top - 22)
        ctx.lineTo(x + b.w, top)
        ctx.fill()
      }
      ctx.fillStyle = p.window
      ctx.globalAlpha = 0.5
      let r = b.seed
      for (let wy = top + 12; wy < GROUND - 10; wy += 18) {
        for (let wx = x + 8; wx < x + b.w - 8; wx += 12) {
          r = (r * 9301 + 49297) % 233280
          if (r / 233280 < 0.28) ctx.fillRect(wx, wy, 5, 7)
        }
      }
      ctx.globalAlpha = 1
    }

    // park trees uptown
    if (p.trees > 0.02) {
      ctx.globalAlpha = p.trees
      const span = g.trees.length * 58
      const off = (g.dist * 0.5) % span
      for (const tr of g.trees) {
        let x = tr.x - off
        if (x < -40) x += span
        ctx.fillStyle = '#5c4a35'
        ctx.fillRect(x - 3, GROUND - 22, 6, 22)
        ctx.fillStyle = '#3f6b45'
        circle(ctx, x, GROUND - 30, tr.r)
        ctx.fillStyle = '#4f7f52'
        circle(ctx, x - tr.r * 0.35, GROUND - 36, tr.r * 0.6)
      }
      ctx.globalAlpha = 1
    }

    // towers below the gap, girders hanging above it
    for (const tw of g.towers) {
      drawGirder(ctx, tw.x, tw.gapY - tw.gap / 2, p.girder)
      drawTower(ctx, tw, tw.gapY + tw.gap / 2, p)
    }

    // fares and power-ups
    for (const it of g.items) drawItem(ctx, it, t)

    // the street, or the water at the harbor
    ctx.fillStyle = p.ground
    ctx.fillRect(-20, GROUND, W + 40, H - GROUND + 20)
    if (p.water < 0.98) {
      ctx.globalAlpha = 1 - p.water
      ctx.fillStyle = '#4a514c'
      ctx.fillRect(-20, GROUND, W + 40, 5)
      ctx.fillStyle = 'rgba(255,250,240,.5)'
      for (let x = -(g.dist % 64); x < W; x += 64) ctx.fillRect(x, GROUND + 20, 30, 3)
      ctx.globalAlpha = 1
    }
    if (p.water > 0.02) {
      ctx.globalAlpha = p.water
      ctx.strokeStyle = 'rgba(243,234,216,.55)'
      ctx.lineWidth = 2
      for (let row = 0; row < 3; row++) {
        ctx.beginPath()
        const y = GROUND + 9 + row * 10
        for (let x = -((g.dist * (0.8 + row * 0.15)) % 40) - 40; x < W + 40; x += 40) {
          ctx.moveTo(x, y)
          ctx.quadraticCurveTo(x + 10, y - 4, x + 20, y)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    // the cab
    const blink = g.invulnT > 0 && Math.floor(t * 14) % 2 === 0
    drawTaxi(ctx, TAXI_X, g.y, g.tilt, t, blink)
    if (g.shield) {
      ctx.save()
      ctx.strokeStyle = '#7cc49a'
      ctx.lineWidth = 3
      ctx.setLineDash([7, 6])
      ctx.lineDashOffset = -t * 30
      ctx.beginPath()
      ctx.arc(TAXI_X, g.y - 4, 40, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
    fx.draw(ctx)
    ctx.restore()

    // power-up timers, bottom left
    let my = GROUND - 18
    const meter = (label: string, dot: string, bar: string, left: number) => {
      ctx.fillStyle = 'rgba(12,18,14,.74)'
      roundRect(ctx, 14, my - 13, 156, 26, 13)
      ctx.fill()
      ctx.fillStyle = dot
      circle(ctx, 27, my, 7)
      ctx.fillStyle = '#fffaf0'
      ctx.font = '600 13px "Work Sans Variable", system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, 40, my)
      ctx.fillStyle = 'rgba(255,250,240,.2)'
      ctx.fillRect(110, my - 2, 48, 4)
      ctx.fillStyle = bar
      ctx.fillRect(110, my - 2, 48 * left, 4)
      my -= 32
    }
    if (g.slowT > 0) meter('Slow-mo', '#6fa3c0', '#f2c230', g.slowT / 5)
    if (g.magnetT > 0) meter('Magnet', '#d06a4f', '#f2c230', g.magnetT / 8)
    if (g.shield) meter('Shield', '#2f6b4f', '#7cc49a', 1)
  })

  const own = phase === 'play' || phase === 'paused'
  return (
    <div ref={rootRef} className="game game--taxi" tabIndex={-1} data-own-escape={own ? 'on' : 'off'}>
      <canvas
        ref={canvas}
        className="game__canvas"
        role="img"
        aria-label={`Taxi Flyer. Score ${score}. Press Space or tap to lift the taxi.`}
        onPointerDown={(e) => {
          e.preventDefault()
          rootRef.current?.focus()
          lift()
        }}
      />
      <div className="game__hud">
        <span className="game__score" aria-hidden="true">{score}</span>
        <span className="game__chip">Fares {fares}</span>
        <span className="game__chip game__chip--soft">{district}</span>
        <Tools onPause={phase === 'play' ? pause : undefined} />
      </div>
      <Banner banner={banner} />
      <Live text={live} />
      {phase === 'ready' && (
        <Intro title="Taxi Flyer" emoji="🚕" best={best} unit="points" onStart={start} keys={[['Space or ↑', 'lift'], ['P', 'pause']]}>
          <p>Thread your flying cab between towers and hanging girders. Each one is a point.</p>
          <p>Grab fares for bonus points, more while your streak lasts. Power-ups: shield, slow-mo and a fare magnet.</p>
        </Intro>
      )}
      {phase === 'paused' && <Paused onResume={resume} onEnd={endRun} />}
    </div>
  )
}

/* ---------- drawing ---------- */

function drawTower(ctx: CanvasRenderingContext2D, tw: Tower, top: number, p: Pal) {
  const x = tw.x
  ctx.fillStyle = p.tower
  ctx.fillRect(x, top, TOWER_W, GROUND - top)
  ctx.fillStyle = p.trim
  ctx.fillRect(x - 4, top, TOWER_W + 8, 12)
  ctx.fillRect(x + TOWER_W - 10, top + 12, 10, GROUND - top - 12)
  if (tw.roof === 1) {
    // a wooden water tank on legs
    ctx.fillStyle = '#6b4a32'
    ctx.fillRect(x + 16, top - 8, 3, 8)
    ctx.fillRect(x + 36, top - 8, 3, 8)
    roundRect(ctx, x + 12, top - 30, 30, 22, 3)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x + 10, top - 30)
    ctx.lineTo(x + 27, top - 42)
    ctx.lineTo(x + 44, top - 30)
    ctx.fill()
  } else if (tw.roof === 2) {
    ctx.fillStyle = p.trim
    ctx.fillRect(x + TOWER_W / 2 - 2, top - 34, 4, 34)
    ctx.fillStyle = '#d65a4a'
    circle(ctx, x + TOWER_W / 2, top - 36, 3)
  }
  ctx.fillStyle = p.window
  let r = tw.seed
  for (let wy = top + 22; wy < GROUND - 8; wy += 20) {
    for (let wx = x + 10; wx < x + TOWER_W - 18; wx += 15) {
      r = (r * 9301 + 49297) % 233280
      if (r / 233280 < 0.55) ctx.fillRect(wx, wy, 8, 10)
    }
  }
}

function drawGirder(ctx: CanvasRenderingContext2D, x: number, bottom: number, color: string) {
  if (bottom <= 0) return
  const w = TOWER_W
  ctx.fillStyle = color
  ctx.fillRect(x + 6, -20, w - 12, bottom + 20)
  ctx.strokeStyle = 'rgba(0,0,0,.28)'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let y = bottom - 12; y > -40; y -= 36) {
    ctx.moveTo(x + 12, y)
    ctx.lineTo(x + w - 12, y - 30)
    ctx.moveTo(x + w - 12, y)
    ctx.lineTo(x + 12, y - 30)
  }
  ctx.stroke()
  ctx.fillStyle = 'rgba(0,0,0,.22)'
  ctx.fillRect(x + 6, -20, 6, bottom + 20)
  ctx.fillRect(x + w - 12, -20, 6, bottom + 20)
  // the cross-beam at the end, and a crane hook
  ctx.fillStyle = color
  ctx.fillRect(x - 4, bottom - 12, w + 8, 12)
  ctx.fillStyle = '#2a2f2c'
  ctx.fillRect(x + w / 2 - 1.5, bottom, 3, 7)
  ctx.strokeStyle = '#2a2f2c'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(x + w / 2 + 4, bottom + 11, 5, Math.PI, Math.PI * 0.2, true)
  ctx.stroke()
}

function drawBridge(ctx: CanvasRenderingContext2D, dist: number, alpha: number, color: string, hole: string) {
  const span = 1500
  const x0 = W + 200 - ((dist * 0.22) % span)
  ctx.save()
  ctx.globalAlpha = alpha * 0.9
  ctx.fillStyle = color
  ctx.strokeStyle = color
  // deck and cables
  ctx.fillRect(x0 - 300, GROUND - 96, 1080, 8)
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x0 - 300, GROUND - 92)
  ctx.quadraticCurveTo(x0 - 120, GROUND - 130, x0 + 27, GROUND - 246)
  ctx.quadraticCurveTo(x0 + 237, GROUND - 60, x0 + 447, GROUND - 246)
  ctx.quadraticCurveTo(x0 + 600, GROUND - 130, x0 + 780, GROUND - 92)
  ctx.stroke()
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 1; i < 14; i++) {
    const tt = i / 14
    const x = x0 + 27 + tt * 420
    const y = (1 - tt) * (1 - tt) * (GROUND - 246) + 2 * (1 - tt) * tt * (GROUND - 60) + tt * tt * (GROUND - 246)
    ctx.moveTo(x, y)
    ctx.lineTo(x, GROUND - 96)
  }
  ctx.stroke()
  // two stone towers with pointed arches
  for (const tx of [x0, x0 + 420]) {
    ctx.fillStyle = color
    ctx.fillRect(tx, GROUND - 250, 54, 250)
    ctx.fillStyle = hole
    for (const ox of [9, 29]) {
      ctx.beginPath()
      ctx.moveTo(tx + ox, GROUND - 108)
      ctx.lineTo(tx + ox, GROUND - 176)
      ctx.quadraticCurveTo(tx + ox + 8, GROUND - 196, tx + ox + 16, GROUND - 176)
      ctx.lineTo(tx + ox + 16, GROUND - 108)
      ctx.fill()
    }
  }
  ctx.restore()
}

function drawItem(ctx: CanvasRenderingContext2D, it: Item, t: number) {
  const { x, y } = it
  if (it.kind === 'fare') {
    ctx.fillStyle = '#fffaf0'
    circle(ctx, x, y, 17)
    ctx.strokeStyle = '#f2c230'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(x, y, 17, 0, Math.PI * 2)
    ctx.stroke()
    // someone hailing a cab
    ctx.fillStyle = '#1f2a22'
    circle(ctx, x - 2, y - 7, 4)
    ctx.fillRect(x - 6, y - 2, 8, 11)
    ctx.save()
    ctx.translate(x + 2, y - 1)
    ctx.rotate(-0.9 + Math.sin(t * 8 + it.t) * 0.25)
    ctx.fillRect(0, -1.5, 10, 3)
    ctx.restore()
    return
  }
  ctx.save()
  ctx.translate(x, y + Math.sin(t * 4) * 3)
  ctx.fillStyle = POWER[it.kind].color
  circle(ctx, 0, 0, 19)
  ctx.strokeStyle = '#fffaf0'
  ctx.lineWidth = 2.5
  ctx.setLineDash([5, 4])
  ctx.lineDashOffset = -t * 20
  ctx.beginPath()
  ctx.arc(0, 0, 23, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#fffaf0'
  ctx.strokeStyle = '#fffaf0'
  if (it.kind === 'shield') {
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(9, -6)
    ctx.quadraticCurveTo(9, 6, 0, 11)
    ctx.quadraticCurveTo(-9, 6, -9, -6)
    ctx.closePath()
    ctx.fill()
  } else if (it.kind === 'slow') {
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(0, 1, 9, 0, Math.PI * 2)
    ctx.moveTo(0, 1)
    ctx.lineTo(0, -5)
    ctx.moveTo(0, 1)
    ctx.lineTo(5, 3)
    ctx.stroke()
    ctx.fillRect(-3, -12, 6, 3)
  } else {
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(0, -1, 7, Math.PI, 0)
    ctx.stroke()
    ctx.fillRect(-9.5, -1, 5, 9)
    ctx.fillRect(4.5, -1, 5, 9)
    ctx.fillStyle = '#c9cfc9'
    ctx.fillRect(-9.5, 6, 5, 3)
    ctx.fillRect(4.5, 6, 5, 3)
  }
  ctx.restore()
}

function drawTaxi(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, t: number, blink: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  if (blink) ctx.globalAlpha = 0.45
  // little rotor on the roof
  ctx.fillStyle = '#1f2a22'
  ctx.fillRect(-1.5, -30, 3, 8)
  ctx.fillStyle = 'rgba(31,42,34,.6)'
  ctx.beginPath()
  ctx.ellipse(0, -30, 30 * Math.abs(Math.sin(t * 36)) + 4, 2.4, 0, 0, Math.PI * 2)
  ctx.fill()
  // roof light
  ctx.fillStyle = '#fffaf0'
  roundRect(ctx, -8, -24, 16, 6, 2)
  ctx.fill()
  ctx.fillStyle = '#1f2a22'
  ctx.fillRect(-5, -22, 10, 2)
  // cabin and body
  ctx.fillStyle = '#f2c230'
  ctx.beginPath()
  ctx.moveTo(-18, -8)
  ctx.lineTo(-11, -19)
  ctx.lineTo(13, -19)
  ctx.lineTo(20, -8)
  ctx.closePath()
  ctx.fill()
  roundRect(ctx, -30, -9, 60, 19, 6)
  ctx.fill()
  ctx.fillStyle = '#9fc6d4'
  ctx.beginPath()
  ctx.moveTo(-14, -9)
  ctx.lineTo(-9, -16)
  ctx.lineTo(-1, -16)
  ctx.lineTo(-1, -9)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(2, -9)
  ctx.lineTo(2, -16)
  ctx.lineTo(11, -16)
  ctx.lineTo(16, -9)
  ctx.closePath()
  ctx.fill()
  // checker band
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#1f2a22' : '#fffaf0'
    ctx.fillRect(-27 + i * 6, 0, 6, 3)
  }
  ctx.fillStyle = '#c99a1a'
  ctx.fillRect(-30, 6, 60, 4)
  ctx.fillStyle = '#fff2b8'
  ctx.fillRect(26, -5, 4, 4)
  ctx.fillStyle = '#d65a4a'
  ctx.fillRect(-30, -5, 3, 4)
  ctx.fillStyle = '#1f2a22'
  circle(ctx, -17, 10, 5.5)
  circle(ctx, 17, 10, 5.5)
  ctx.fillStyle = '#9aa29b'
  circle(ctx, -17, 10, 2)
  circle(ctx, 17, 10, 2)
  ctx.restore()
}
