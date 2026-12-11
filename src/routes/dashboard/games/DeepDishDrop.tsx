import { useRef, useState, type PointerEvent } from 'react'
import type { GameProps } from './index'
import { getStore } from '../store'
import { Fx, H, W, circle, clamp, rand, roundRect, sfx, useAutoPause, useCanvasLoop, useGameKeys } from './engine'
import { Banner, Intro, Live, Paused, Tools } from './GameUI'
import './games.css'

/*
 * Deep Dish Drop: a sixty-second round on the lakefront. Catch Chicago treats in a deep-dish pan,
 * chain catches into combos, dodge parking tickets, ride out gusts off the lake and shoo the pigeons.
 */
const PAN_Y = H - 70
const LAKE_Y = 362
const BOARD_Y = 452
const ROUND = 60

type Phase = 'ready' | 'play' | 'paused' | 'over'
type Kind = 'slice' | 'hotdog' | 'popcorn' | 'golden' | 'heart' | 'magnet' | 'bigpan' | 'ticket'
const INFO: Record<Kind, { pts: number; food: boolean }> = {
  slice: { pts: 10, food: true },
  hotdog: { pts: 8, food: true },
  popcorn: { pts: 6, food: true },
  golden: { pts: 50, food: true },
  heart: { pts: 15, food: false },
  magnet: { pts: 0, food: false },
  bigpan: { pts: 0, food: false },
  ticket: { pts: 0, food: false },
}
const WAVES = [
  { name: 'Lunch rush', every: 0.8, speed: 150, ticket: 0.12 },
  { name: 'Pigeons on patrol', every: 0.64, speed: 180, ticket: 0.15 },
  { name: 'Lake effect', every: 0.52, speed: 210, ticket: 0.19 },
  { name: 'Final stretch', every: 0.42, speed: 240, ticket: 0.23 },
]
type Drop = { x: number; y: number; py: number; vx: number; vy: number; rot: number; vr: number; kind: Kind; t: number; gone: boolean; ph: number }
type Bird = { x: number; y: number; dir: 1 | -1; t: number; carry: Kind | null; shooed: boolean }

const tier = (combo: number) => (combo >= 15 ? 4 : combo >= 10 ? 3 : combo >= 5 ? 2 : 1)

function makeSkyline() {
  const out: { x: number; w: number; h: number; kind: 0 | 1 | 2; seed: number }[] = []
  let x = -10
  while (x < W + 10) {
    const w = rand(30, 58)
    out.push({ x, w, h: rand(70, 190), kind: 0, seed: Math.floor(rand(1, 99999)) })
    x += w + rand(-4, 6)
  }
  // two signature towers: one tapered with twin masts, one stepped supertall
  const a = out[Math.floor(out.length * 0.32)]
  Object.assign(a, { w: 50, h: 262, kind: 1 })
  const b = out[Math.floor(out.length * 0.62)]
  Object.assign(b, { w: 60, h: 300, kind: 2 })
  return out
}

function makeWorld() {
  return {
    phase: 'ready' as Phase,
    time: 0,
    wave: 0,
    lives: 3,
    score: 0,
    combo: 0,
    bestCombo: 0,
    x: W / 2,
    vx: 0,
    target: null as number | null,
    dashT: 0,
    dashCd: 0,
    dashDir: 1 as 1 | -1,
    bigT: 0,
    magnetT: 0,
    hurtT: 0,
    spawnT: 0.5,
    drops: [] as Drop[],
    birds: [] as Bird[],
    birdT: 4,
    wind: 0,
    gustDir: 0 as -1 | 0 | 1,
    gustT: 0,
    nextGust: 19,
    pile: [] as Kind[],
    keys: { l: false, r: false },
    lastTap: 0,
    overT: 0,
    finished: false,
    secs: ROUND,
    skyline: makeSkyline(),
    streaks: Array.from({ length: 16 }, () => ({ x: rand(0, W), y: rand(30, PAN_Y - 60), l: rand(30, 90) })),
  }
}

export default function DeepDishDrop({ onFinish }: GameProps) {
  const best = getStore().best.deepdish ?? 0
  const rootRef = useRef<HTMLDivElement>(null)
  const [g] = useState(makeWorld)
  const [fx] = useState(() => new Fx())
  const [phase, setPhaseState] = useState<Phase>('ready')
  const [hud, setHud] = useState({ score: 0, lives: 3, mult: 1, secs: ROUND, wave: 0 })
  const [banner, setBanner] = useState<{ text: string; k: number; tone?: 'warn' } | null>(null)
  const [live, setLive] = useState('')

  const setPhase = (p: Phase) => {
    g.phase = p
    setPhaseState(p)
  }
  const sync = () => setHud({ score: g.score, lives: g.lives, mult: tier(g.combo), secs: g.secs, wave: g.wave })
  const announce = (text: string, show = true, tone?: 'warn') => {
    setLive(text)
    if (show) setBanner({ text, k: performance.now(), tone })
  }
  const xpFor = (s: number) => (s > 0 ? Math.min(140, 15 + Math.floor(s / 5)) : 0)
  const half = () => (g.bigT > 0 ? 84 : 56)

  const start = () => {
    if (g.phase !== 'ready') return
    setPhase('play')
    announce(`Wave 1 · ${WAVES[0].name}`)
    sfx.level()
    rootRef.current?.focus()
  }
  const pause = () => {
    if (g.phase === 'play') {
      g.keys.l = g.keys.r = false
      setPhase('paused')
    }
  }
  const resume = () => {
    if (g.phase !== 'paused') return
    setPhase('play')
    rootRef.current?.focus()
  }
  const finish = () => {
    if (g.finished) return
    g.finished = true
    onFinish(g.score, xpFor(g.score))
  }
  const end = (why: string, good: boolean) => {
    setPhase('over')
    g.overT = 0
    if (good) sfx.win()
    else sfx.hit()
    announce(`${why} ${g.score} points, best combo ${g.bestCombo}.`, false)
    setBanner({ text: why, k: performance.now(), tone: good ? undefined : 'warn' })
  }
  const endRun = () => {
    setPhase('over')
    g.overT = 1
    finish()
  }
  const dash = (dir?: number) => {
    if (g.phase !== 'play' || g.dashCd > 0) return
    g.dashDir = (dir ? Math.sign(dir) : g.keys.l ? -1 : g.keys.r ? 1 : g.dashDir) as 1 | -1
    g.dashT = 0.15
    g.dashCd = 0.9
    g.target = null
    sfx.dash()
  }

  useAutoPause(pause)
  useGameKeys(
    (e) => {
      const k = e.code
      if (k === 'ArrowLeft' || k === 'KeyA') { e.preventDefault(); g.keys.l = true; g.target = null }
      else if (k === 'ArrowRight' || k === 'KeyD') { e.preventDefault(); g.keys.r = true; g.target = null }
      else if (k === 'ShiftLeft' || k === 'ShiftRight' || k === 'Space' || k === 'ArrowUp') {
        e.preventDefault()
        if (g.phase === 'ready' && k === 'Space') start()
        else if (!e.repeat) dash()
      } else if (k === 'KeyP' || e.key === 'Escape') {
        if (g.phase === 'play') { e.preventDefault(); pause() }
        else if (g.phase === 'paused') { e.preventDefault(); resume() }
      }
    },
    (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') g.keys.l = false
      if (e.code === 'ArrowRight' || e.code === 'KeyD') g.keys.r = false
    },
  )

  const toWorld = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    rootRef.current?.focus()
    if (g.phase !== 'play') return
    const p = toWorld(e)
    // shoo a pigeon and it drops what it took
    const bird = g.birds.find((b) => !b.shooed && Math.hypot(b.x - p.x, b.y - p.y) < 40)
    if (bird) {
      bird.shooed = true
      g.score += 5
      fx.pop(bird.x, bird.y - 22, 'Shoo! +5', '#fffaf0', 18)
      fx.burst(bird.x, bird.y, '#c9cfc9', 10, 160, { chip: true })
      sfx.miss()
      if (bird.carry) {
        g.drops.push({ x: bird.x, y: bird.y + 10, py: bird.y + 10, vx: 0, vy: 90, rot: 0, vr: rand(-2, 2), kind: bird.carry, t: 0, gone: false, ph: 0 })
        bird.carry = null
      }
      sync()
      return
    }
    const now = performance.now()
    if (now - g.lastTap < 300) dash(p.x - g.x)
    g.lastTap = now
    g.target = p.x
  }
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (g.phase !== 'play') return
    if (e.pointerType === 'mouse' || e.buttons) g.target = toWorld(e).x
  }

  const catchDrop = (d: Drop) => {
    d.gone = true
    const k = d.kind
    if (k === 'ticket') {
      g.lives--
      g.combo = 0
      g.hurtT = 0.5
      fx.kick(10)
      fx.burst(d.x, PAN_Y, '#f08a3a', 16, 240, { chip: true })
      fx.pop(d.x, PAN_Y - 36, 'Ticket! −1 life', '#ffb4a3', 20)
      sfx.hit()
      announce(`Parking ticket. ${g.lives} ${g.lives === 1 ? 'life' : 'lives'} left.`, false)
      sync()
      if (g.lives <= 0) end('Out of lives!', false)
      return
    }
    if (k === 'heart') {
      if (g.lives < 3) {
        g.lives++
        fx.pop(d.x, PAN_Y - 36, '+1 life', '#ffb4a3')
      } else {
        g.score += 15
        fx.pop(d.x, PAN_Y - 36, '+15', '#fffaf0')
      }
      fx.burst(d.x, PAN_Y, '#d65a4a', 14, 200)
      sfx.power()
      sync()
      return
    }
    if (k === 'magnet' || k === 'bigpan') {
      if (k === 'magnet') g.magnetT = 6
      else g.bigT = 8
      fx.pop(d.x, PAN_Y - 36, k === 'magnet' ? 'Magnet!' : 'Big pan!', '#cfe8d6', 20)
      fx.burst(d.x, PAN_Y, '#2f6b4f', 16, 220)
      sfx.power()
      announce(k === 'magnet' ? 'Magnet: treats drift to your pan for six seconds.' : 'Big pan for eight seconds.', false)
      return
    }
    const before = tier(g.combo)
    g.combo++
    g.bestCombo = Math.max(g.bestCombo, g.combo)
    const mult = tier(g.combo)
    const pts = INFO[k].pts * mult
    g.score += pts
    g.pile.push(k)
    if (g.pile.length > 3) g.pile.shift()
    fx.pop(d.x, PAN_Y - 34, `+${pts}`, k === 'golden' ? '#f2c230' : '#fffaf0', k === 'golden' ? 28 : 22)
    fx.burst(d.x, PAN_Y - 6, k === 'golden' ? '#f2c230' : '#f3d27a', k === 'golden' ? 26 : 10, k === 'golden' ? 300 : 180)
    if (k === 'golden') sfx.win()
    else sfx.coin()
    if (mult > before) {
      setBanner({ text: `Combo ×${mult}`, k: performance.now() })
      setLive(`Combo times ${mult}.`)
      sfx.power()
    }
    sync()
  }

  const spawn = () => {
    const wv = WAVES[g.wave]
    const r = Math.random()
    let kind: Kind
    if (r < wv.ticket) kind = 'ticket'
    else if (r < wv.ticket + 0.025) kind = 'golden'
    else if (r < wv.ticket + 0.055) kind = g.lives < 3 ? 'heart' : 'slice'
    else if (r < wv.ticket + 0.085) kind = 'magnet'
    else if (r < wv.ticket + 0.115) kind = 'bigpan'
    else {
      const f = Math.random()
      kind = f < 0.42 ? 'slice' : f < 0.77 ? 'hotdog' : 'popcorn'
    }
    const vy = wv.speed + rand(0, 70) + (kind === 'golden' ? 90 : 0)
    g.drops.push({ x: rand(40, W - 40), y: -30, py: -30, vx: rand(-20, 20), vy, rot: rand(0, 6), vr: rand(-2, 2), kind, t: 0, gone: false, ph: rand(0, 6) })
  }

  const canvas = useCanvasLoop((ctx, dt, t) => {
    const playing = g.phase === 'play'
    if (g.phase !== 'paused') fx.update(dt)

    /* ---------- update ---------- */
    if (playing) {
      g.time += dt
      const secs = Math.max(0, Math.ceil(ROUND - g.time))
      if (secs !== g.secs) {
        g.secs = secs
        if (secs <= 5 && secs > 0) sfx.tick()
        sync()
      }
      const wave = Math.min(3, Math.floor(g.time / 15))
      if (wave !== g.wave) {
        g.wave = wave
        sfx.level()
        announce(`Wave ${wave + 1} · ${WAVES[wave].name}`)
        sync()
      }
      g.dashCd = Math.max(0, g.dashCd - dt)
      g.bigT = Math.max(0, g.bigT - dt)
      g.magnetT = Math.max(0, g.magnetT - dt)
      g.hurtT = Math.max(0, g.hurtT - dt)

      // the pan
      if (g.dashT > 0) {
        g.dashT -= dt
        g.vx = g.dashDir * 1250
        fx.trail(g.x - g.dashDir * 50, PAN_Y + 10, 'rgba(243,234,216,.5)', 8, -g.dashDir * 80)
      } else if (g.keys.l || g.keys.r) {
        const dir = (g.keys.r ? 1 : 0) - (g.keys.l ? 1 : 0)
        g.vx = dir ? clamp(g.vx + dir * 3600 * dt, -560, 560) : g.vx * Math.exp(-16 * dt)
      } else if (g.target !== null) {
        g.vx = clamp((g.target - g.x) * 14, -950, 950)
      } else {
        g.vx *= Math.exp(-16 * dt)
      }
      const h = half()
      g.x = clamp(g.x + g.vx * dt, h + 8, W - h - 8)
      if (Math.abs(g.vx) > 20) g.dashDir = (g.vx > 0 ? 1 : -1)

      // wind
      if (g.wave >= 1 && g.time >= g.nextGust) {
        g.gustDir = Math.random() < 0.5 ? -1 : 1
        g.gustT = 3.2
        g.nextGust = g.time + rand(7, 11)
        sfx.gust()
        announce(g.gustDir < 0 ? 'Gust off the lake ←' : 'Gust off the prairie →')
      }
      g.gustT = Math.max(0, g.gustT - dt)
      const windTarget = g.gustT > 0 ? g.gustDir * (g.wave >= 2 ? 170 : 105) : 0
      g.wind += (windTarget - g.wind) * Math.min(1, dt * 3)

      // drops
      g.spawnT -= dt
      if (g.spawnT <= 0) {
        g.spawnT = WAVES[g.wave].every * rand(0.7, 1.25)
        spawn()
      }
      for (const d of g.drops) {
        if (d.gone) continue
        if (g.phase !== 'play') break
        d.t += dt
        d.py = d.y
        d.vy += 40 * dt
        d.vx += g.wind * dt
        if (g.magnetT > 0 && d.kind !== 'ticket' && d.y > 110) d.vx = clamp(d.vx + Math.sign(g.x - d.x) * 700 * dt, -320, 320)
        d.vx *= 0.995
        d.x += d.vx * dt
        if (d.kind === 'golden') d.x += Math.sin(d.t * 4 + d.ph) * 110 * dt
        if (d.x < 18 || d.x > W - 18) {
          d.x = clamp(d.x, 18, W - 18)
          d.vx *= -0.5
        }
        d.y += d.vy * dt
        d.rot += d.vr * dt
        if (d.py < PAN_Y - 4 && d.y >= PAN_Y - 4 && Math.abs(d.x - g.x) < h + 6) catchDrop(d)
        else if (d.y > H + 30) {
          d.gone = true
          if (INFO[d.kind].food) {
            if (g.combo >= 5) fx.pop(clamp(d.x, 60, W - 60), H - 30, 'Combo dropped', '#c9cfc9', 16)
            g.combo = 0
            sync()
          }
        }
      }
      g.drops = g.drops.filter((d) => !d.gone)

      // pigeons
      if (g.wave >= 1) {
        g.birdT -= dt
        if (g.birdT <= 0) {
          const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1
          g.birds.push({ x: dir > 0 ? -40 : W + 40, y: rand(110, 250), dir, t: rand(0, 6), carry: null, shooed: false })
          g.birdT = rand(5, 8) - g.wave * 0.7
        }
      }
      for (const b of g.birds) {
        b.t += dt
        if (b.shooed) {
          b.x += b.dir * 280 * dt
          b.y -= 260 * dt
          continue
        }
        b.x += b.dir * 165 * dt
        b.y += Math.sin(b.t * 3) * 20 * dt
        if (!b.carry) {
          const d = g.drops.find((d) => !d.gone && INFO[d.kind].food && Math.hypot(d.x - b.x, d.y - b.y) < 28)
          if (d) {
            d.gone = true
            b.carry = d.kind
            fx.pop(b.x, b.y - 24, 'Snatched!', '#c9cfc9', 16)
            sfx.miss()
          }
        }
      }
      g.birds = g.birds.filter((b) => b.x > -60 && b.x < W + 60 && b.y > -60)

      if (g.phase === 'play' && g.time >= ROUND) end('Time!', true)
    } else if (g.phase === 'over') {
      g.overT += dt
      if (g.overT > 1) finish()
    } else if (g.phase === 'ready') {
      g.x = W / 2 + Math.sin(t * 1.4) * 60
    }

    /* ---------- draw ---------- */
    ctx.save()
    fx.begin(ctx)
    const sky = ctx.createLinearGradient(0, 0, 0, LAKE_Y)
    sky.addColorStop(0, '#2a3b50')
    sky.addColorStop(1, '#e3a66c')
    ctx.fillStyle = sky
    ctx.fillRect(-20, -20, W + 40, LAKE_Y + 20)
    ctx.fillStyle = '#f3cf8e'
    circle(ctx, 640, 338, 38)

    // skyline, with a flag that shows the wind
    for (const b of g.skyline) {
      const top = LAKE_Y - b.h
      ctx.fillStyle = '#1f2c36'
      if (b.kind === 1) {
        ctx.beginPath()
        ctx.moveTo(b.x, LAKE_Y)
        ctx.lineTo(b.x + 6, top)
        ctx.lineTo(b.x + b.w - 6, top)
        ctx.lineTo(b.x + b.w, LAKE_Y)
        ctx.fill()
        ctx.fillRect(b.x + 12, top - 40, 3, 40)
        ctx.fillRect(b.x + b.w - 15, top - 40, 3, 40)
      } else if (b.kind === 2) {
        ctx.fillRect(b.x, top + 70, b.w, b.h - 70)
        ctx.fillRect(b.x + 8, top + 30, b.w - 16, 40)
        ctx.fillRect(b.x + 16, top, b.w - 32, 30)
        ctx.fillRect(b.x + 20, top - 46, 3, 46)
        ctx.fillRect(b.x + b.w - 23, top - 40, 3, 40)
      } else {
        ctx.fillRect(b.x, top, b.w, b.h)
      }
      ctx.fillStyle = 'rgba(244,207,114,.6)'
      let r = b.seed
      for (let wy = top + 10; wy < LAKE_Y - 8; wy += 14) {
        for (let wx = b.x + 7; wx < b.x + b.w - 7; wx += 10) {
          r = (r * 9301 + 49297) % 233280
          if (r / 233280 < 0.22) ctx.fillRect(wx, wy, 4, 6)
        }
      }
    }
    const pole = g.skyline[Math.floor(g.skyline.length * 0.62)]
    const fx0 = pole.x + pole.w / 2 + 12
    const fy0 = LAKE_Y - pole.h - 44
    ctx.fillStyle = '#1f2c36'
    ctx.fillRect(fx0 - 1, fy0, 2, 20)
    const lean = clamp(g.wind / 170, -1, 1)
    const wave = Math.sin(t * 9) * 2
    ctx.fillStyle = '#d65a4a'
    ctx.beginPath()
    ctx.moveTo(fx0, fy0)
    ctx.lineTo(fx0 + 22 * (lean || 0.35), fy0 + 4 + wave + (1 - Math.abs(lean)) * 6)
    ctx.lineTo(fx0, fy0 + 10)
    ctx.fill()

    // the lake and the boardwalk
    ctx.fillStyle = '#3f6f78'
    ctx.fillRect(-20, LAKE_Y, W + 40, BOARD_Y - LAKE_Y)
    ctx.strokeStyle = 'rgba(243,234,216,.28)'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let row = 0; row < 4; row++) {
      const y = LAKE_Y + 14 + row * 20
      const shift = (t * (12 + row * 6)) % 60
      for (let x = -60 + shift - (row % 2) * 30; x < W + 60; x += 60) {
        ctx.moveTo(x, y)
        ctx.lineTo(x + 22, y)
      }
    }
    ctx.stroke()
    ctx.fillStyle = '#7a5a40'
    ctx.fillRect(-20, BOARD_Y, W + 40, H - BOARD_Y + 20)
    ctx.fillStyle = '#6a4c35'
    for (let x = 0; x < W; x += 38) ctx.fillRect(x, BOARD_Y, 2, H - BOARD_Y)
    ctx.fillStyle = '#5c4230'
    ctx.fillRect(-20, BOARD_Y, W + 40, 4)

    // wind streaks
    if (Math.abs(g.wind) > 8) {
      ctx.strokeStyle = `rgba(255,250,240,${Math.min(0.5, Math.abs(g.wind) / 340)})`
      ctx.lineWidth = 2
      ctx.beginPath()
      for (const s of g.streaks) {
        s.x += g.wind * 2.4 * dt
        if (s.x > W + 100) s.x = -100
        if (s.x < -100) s.x = W + 100
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x + s.l * Math.sign(g.wind), s.y)
      }
      ctx.stroke()
    }

    for (const d of g.drops) drawDrop(ctx, d.kind, d.x, d.y, d.rot, 1, t)
    for (const b of g.birds) drawBird(ctx, b)
    drawPan(ctx, g.x, half() * 2, g.hurtT > 0, g.pile, t)
    fx.draw(ctx)
    ctx.restore()

    // dash and power-up meters under the pan
    if (g.phase === 'play') {
      ctx.fillStyle = 'rgba(12,18,14,.55)'
      roundRect(ctx, g.x - 30, PAN_Y + 34, 60, 6, 3)
      ctx.fill()
      ctx.fillStyle = g.dashCd > 0 ? '#c9cfc9' : '#f2c230'
      roundRect(ctx, g.x - 30, PAN_Y + 34, 60 * (1 - g.dashCd / 0.9), 6, 3)
      ctx.fill()
      let my = 22
      const tag = (label: string, left: number) => {
        ctx.fillStyle = 'rgba(12,18,14,.72)'
        roundRect(ctx, W - 160, H - 46 - my, 146, 26, 13)
        ctx.fill()
        ctx.fillStyle = '#fffaf0'
        ctx.font = '600 13px "Work Sans Variable", system-ui, sans-serif'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, W - 146, H - 33 - my)
        ctx.fillStyle = 'rgba(255,250,240,.2)'
        ctx.fillRect(W - 70, H - 35 - my, 46, 4)
        ctx.fillStyle = '#7cc49a'
        ctx.fillRect(W - 70, H - 35 - my, 46 * left, 4)
        my += 32
      }
      if (g.magnetT > 0) tag('Magnet', g.magnetT / 6)
      if (g.bigT > 0) tag('Big pan', g.bigT / 8)
    }
  })

  const own = phase === 'play' || phase === 'paused'
  const mm = `${Math.floor(hud.secs / 60)}:${String(hud.secs % 60).padStart(2, '0')}`
  return (
    <div ref={rootRef} className="game game--deepdish" tabIndex={-1} data-own-escape={own ? 'on' : 'off'}>
      <canvas
        ref={canvas}
        className="game__canvas"
        role="img"
        aria-label={`Deep Dish Drop. Score ${hud.score}. Move the pan with the arrow keys or by dragging.`}
        onPointerDown={onDown}
        onPointerMove={onMove}
      />
      <div className="game__hud">
        <span className="game__score" aria-hidden="true">{hud.score}</span>
        <span className={`game__chip${hud.secs <= 10 && phase === 'play' ? ' game__chip--warn' : ''}`}>{mm}</span>
        <span className="game__chip game__lives" aria-label={`${hud.lives} lives`}>
          {[0, 1, 2].map((i) => <span key={i} className={i < hud.lives ? '' : 'is-lost'} aria-hidden="true">♥</span>)}
        </span>
        {hud.mult > 1 && <span className="game__chip game__chip--combo">Combo ×{hud.mult}</span>}
        <span className="game__chip game__chip--soft">Wave {hud.wave + 1}</span>
        <Tools onPause={phase === 'play' ? pause : undefined} />
      </div>
      <Banner banner={banner} />
      <Live text={live} />
      {phase === 'ready' && (
        <Intro
          title="Deep Dish Drop"
          emoji="🍕"
          best={best}
          unit="points"
          onStart={start}
          keys={[['← →', 'move'], ['Shift', 'dash'], ['P', 'pause']]}
        >
          <p>One minute on the lakefront. Catch deep dish, hot dogs and popcorn; chain catches for up to ×4 points.</p>
          <p>Parking tickets cost a life. Gusts push the food sideways, and pigeons snatch it: click one to shoo it.</p>
        </Intro>
      )}
      {phase === 'paused' && <Paused onResume={resume} onEnd={endRun} />}
    </div>
  )
}

/* ---------- drawing ---------- */

function drawPan(ctx: CanvasRenderingContext2D, x: number, w: number, hurt: boolean, pile: Kind[], t: number) {
  const y = PAN_Y
  pile.forEach((k, i) => drawDrop(ctx, k, x - 22 + i * 22, y - 6 - (i % 2) * 5, (i - 1) * 0.35, 0.62, t))
  ctx.fillStyle = hurt ? '#a63d2a' : '#2d3236'
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y)
  ctx.lineTo(x + w / 2, y)
  ctx.lineTo(x + w / 2 - 10, y + 28)
  ctx.lineTo(x - w / 2 + 10, y + 28)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.14)'
  ctx.fillRect(x - w / 2 + 14, y + 9, w - 28, 3)
  ctx.fillStyle = '#5b6468'
  roundRect(ctx, x - w / 2 - 6, y - 4, w + 12, 8, 4)
  ctx.fill()
  ctx.fillStyle = '#2d3236'
  roundRect(ctx, x - w / 2 - 16, y + 4, 14, 7, 3)
  ctx.fill()
  roundRect(ctx, x + w / 2 + 2, y + 4, 14, 7, 3)
  ctx.fill()
}

function drawBird(ctx: CanvasRenderingContext2D, b: Bird) {
  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.scale(b.dir, 1)
  const flap = Math.sin(b.t * 18)
  ctx.fillStyle = '#5b6360'
  ctx.beginPath()
  ctx.moveTo(-13, 0)
  ctx.lineTo(-24, -4)
  ctx.lineTo(-24, 4)
  ctx.fill()
  ctx.fillStyle = '#8d9590'
  ctx.beginPath()
  ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#5b6360'
  circle(ctx, 12, -5, 6)
  ctx.fillStyle = '#e0a040'
  ctx.beginPath()
  ctx.moveTo(17, -6)
  ctx.lineTo(23, -3.5)
  ctx.lineTo(17, -2)
  ctx.fill()
  ctx.fillStyle = '#1f2a22'
  circle(ctx, 13.5, -6.5, 1.4)
  ctx.fillStyle = '#6f7772'
  ctx.beginPath()
  ctx.moveTo(-7, -2)
  ctx.lineTo(7, -2)
  ctx.lineTo(-3, -2 - 15 * flap)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  if (b.carry) drawDrop(ctx, b.carry, b.x + b.dir * 4, b.y + 15, 0, 0.6, b.t)
}

function drawDrop(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, rot: number, s: number, t: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(s, s)
  switch (kind) {
    case 'slice': {
      ctx.fillStyle = '#d9a04a'
      ctx.beginPath()
      ctx.moveTo(0, -21)
      ctx.lineTo(19, 12)
      ctx.quadraticCurveTo(0, 21, -19, 12)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#b83a26'
      ctx.beginPath()
      ctx.moveTo(0, -13)
      ctx.lineTo(12, 8)
      ctx.quadraticCurveTo(0, 13, -12, 8)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#f3d27a'
      circle(ctx, -3, 2, 2.4)
      circle(ctx, 4, 6, 2)
      circle(ctx, 1, -4, 1.8)
      break
    }
    case 'hotdog': {
      ctx.fillStyle = '#d9a35b'
      ctx.beginPath()
      ctx.ellipse(0, 3, 22, 8, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#b5482f'
      ctx.beginPath()
      ctx.ellipse(0, -1, 21, 4.8, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#f2c230'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = -15; i <= 15; i += 5) {
        if (i === -15) ctx.moveTo(i, -2)
        else ctx.lineTo(i, (i + 15) % 10 === 0 ? -1 : -4)
      }
      ctx.stroke()
      ctx.fillStyle = '#4f9a4a'
      circle(ctx, -9, -4, 1.8)
      circle(ctx, 1, -5, 1.8)
      circle(ctx, 9, -4, 1.8)
      ctx.fillStyle = '#7fb04a'
      ctx.beginPath()
      ctx.ellipse(15, -5, 4.5, 2, 0.3, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'popcorn': {
      ctx.fillStyle = '#fff3cf'
      for (const [px, py, r] of [[-8, -6, 5], [-1, -10, 6], [6, -7, 5], [10, -2, 4], [0, -3, 5], [-10, -1, 4]] as const) circle(ctx, px, py, r)
      ctx.fillStyle = '#fffaf0'
      ctx.beginPath()
      ctx.moveTo(-13, -1)
      ctx.lineTo(13, -1)
      ctx.lineTo(9, 19)
      ctx.lineTo(-9, 19)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#c23a2b'
      for (const sx of [-7, 3]) {
        ctx.beginPath()
        ctx.moveTo(sx, -1)
        ctx.lineTo(sx + 4.5, -1)
        ctx.lineTo(sx + 3.5, 19)
        ctx.lineTo(sx + 0.8, 19)
        ctx.closePath()
        ctx.fill()
      }
      break
    }
    case 'golden': {
      ctx.fillStyle = '#b8860b'
      circle(ctx, 0, 0, 20)
      ctx.fillStyle = '#f2c230'
      circle(ctx, 0, 0, 16)
      ctx.fillStyle = '#b8860b'
      ctx.beginPath()
      ctx.moveTo(0, -10)
      ctx.lineTo(9, 7)
      ctx.quadraticCurveTo(0, 11, -9, 7)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#fff3c0'
      ctx.lineWidth = 2
      ctx.setLineDash([3, 4])
      ctx.lineDashOffset = -t * 24
      ctx.beginPath()
      ctx.arc(0, 0, 25, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      break
    }
    case 'heart': {
      ctx.rotate(-rot)
      ctx.fillStyle = '#d65a4a'
      ctx.strokeStyle = '#fffaf0'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(0, 16)
      ctx.bezierCurveTo(-24, 0, -12, -18, 0, -7)
      ctx.bezierCurveTo(12, -18, 24, 0, 0, 16)
      ctx.fill()
      ctx.stroke()
      break
    }
    case 'magnet':
    case 'bigpan': {
      ctx.rotate(-rot)
      ctx.fillStyle = '#2f6b4f'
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
      if (kind === 'magnet') {
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.arc(0, -1, 7, Math.PI, 0)
        ctx.stroke()
        ctx.fillRect(-9.5, -1, 5, 9)
        ctx.fillRect(4.5, -1, 5, 9)
      } else {
        ctx.beginPath()
        ctx.moveTo(-12, -3)
        ctx.lineTo(12, -3)
        ctx.lineTo(9, 6)
        ctx.lineTo(-9, 6)
        ctx.closePath()
        ctx.fill()
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(-14, -9); ctx.lineTo(14, -9)
        ctx.moveTo(-14, -9); ctx.lineTo(-10, -12)
        ctx.moveTo(14, -9); ctx.lineTo(10, -12)
        ctx.stroke()
      }
      break
    }
    case 'ticket': {
      ctx.fillStyle = '#f08a3a'
      roundRect(ctx, -21, -14, 42, 28, 3)
      ctx.fill()
      ctx.fillStyle = '#fffaf0'
      ctx.fillRect(-17, -10, 34, 9)
      ctx.fillStyle = '#1f2a22'
      ctx.font = '700 8px "Work Sans Variable", system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('TICKET', 0, -5.2)
      ctx.fillRect(-15, 3, 20, 2)
      ctx.fillRect(-15, 8, 13, 2)
      ctx.fillStyle = '#a63d2a'
      circle(ctx, 12, 6, 4.5)
      break
    }
  }
  ctx.restore()
}
