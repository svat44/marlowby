/*
 * What makes a skyline read as real buildings and not plain blocks: a raised rim round every roof, a stone
 * ledge under it, and the clutter on top, above all New York's wooden water tanks. It is all worked out
 * from the roofs in the model, once, when the city loads.
 */
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Vector3, type Object3D,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { instanced, rng, type Inst } from '../util'
import { underCitySky } from './field'

type Roof = {
  seed: number
  y: number
  /** x, z for each corner, six numbers to a triangle */
  tris: number[]
  area: number
  x: number
  z: number
}

/** Walks the model once: every flat top, both as height-map triangles and gathered into whole roofs. */
export function readRoofs(model: Object3D) {
  const flat: number[] = []
  const roofs = new Map<string, Roof>()
  const a = new Vector3()
  const b = new Vector3()
  const c = new Vector3()
  const edge = new Vector3()
  const other = new Vector3()
  const seen = new Set<string>()
  model.updateMatrixWorld(true)
  model.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const at = o.geometry.attributes.position
    const tags = o.geometry.attributes._seed
    const index = o.geometry.index!
    for (let i = 0; i < index.count; i += 3) {
      const first = index.getX(i)
      a.fromBufferAttribute(at, first).applyMatrix4(o.matrixWorld)
      b.fromBufferAttribute(at, index.getX(i + 1)).applyMatrix4(o.matrixWorld)
      c.fromBufferAttribute(at, index.getX(i + 2)).applyMatrix4(o.matrixWorld)
      edge.subVectors(b, a)
      other.subVectors(c, a)
      edge.cross(other)
      const size = edge.length()
      if (size < 1e-7 || Math.abs(edge.y) / size < 0.7) continue
      flat.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
      // only level roofs are dressed, so spires and slopes stay as they are
      if (Math.abs(edge.y) / size < 0.995 || a.y < 0.12) continue
      const seed = Math.round(tags.getX(first))
      const key = `${seed}|${Math.round(a.y * 40)}`
      const mark = [a, b, c].map((p) => `${Math.round(p.x * 100)},${Math.round(p.z * 100)}`).sort().join(';') + key
      if (seen.has(mark)) continue
      seen.add(mark)
      let roof = roofs.get(key)
      if (!roof) roofs.set(key, (roof = { seed, y: a.y, tris: [], area: 0, x: 0, z: 0 }))
      roof.tris.push(a.x, a.z, b.x, b.z, c.x, c.z)
      const area = size / 2
      roof.x += ((a.x + b.x + c.x) / 3) * area
      roof.z += ((a.z + b.z + c.z) / 3) * area
      roof.area += area
    }
  })
  for (const roof of roofs.values()) {
    roof.x /= roof.area
    roof.z /= roof.area
  }
  return { flat: new Float32Array(flat), roofs: [...roofs.values()] }
}

/** The outline of a roof: the edges that only one of its triangles uses. `ox, oz` point away from it. */
function outline(roof: Roof) {
  const name = (x: number, z: number) => `${Math.round(x * 100)},${Math.round(z * 100)}`
  const edges = new Map<string, { count: number; ax: number; az: number; bx: number; bz: number; cx: number; cz: number }>()
  const t = roof.tris
  for (let i = 0; i < t.length; i += 6)
    for (let e = 0; e < 3; e++) {
      const p = i + e * 2
      const q = i + ((e + 1) % 3) * 2
      const r = i + ((e + 2) % 3) * 2
      const one = name(t[p], t[p + 1])
      const two = name(t[q], t[q + 1])
      if (one === two) continue
      const key = one < two ? `${one}/${two}` : `${two}/${one}`
      const had = edges.get(key)
      if (had) had.count++
      else edges.set(key, { count: 1, ax: t[p], az: t[p + 1], bx: t[q], bz: t[q + 1], cx: t[r], cz: t[r + 1] })
    }
  const rim: { ax: number; az: number; bx: number; bz: number; ox: number; oz: number; long: number }[] = []
  for (const e of edges.values()) {
    if (e.count !== 1) continue
    const long = Math.hypot(e.bx - e.ax, e.bz - e.az)
    if (long < 0.03) continue
    let ox = (e.bz - e.az) / long
    let oz = -(e.bx - e.ax) / long
    if ((e.cx - e.ax) * ox + (e.cz - e.az) * oz > 0) {
      ox = -ox
      oz = -oz
    }
    rim.push({ ax: e.ax, az: e.az, bx: e.bx, bz: e.bz, ox, oz, long })
  }
  return rim
}

type P = [number, number, number]

class Builder {
  at: number[] = []
  normal: number[] = []
  colour: number[] = []
  /** A flat four-cornered face, wound to match the way it is meant to face. */
  quad(a: P, b: P, c: P, d: P, n: P, tint: Color) {
    const ux = b[0] - a[0]
    const uy = b[1] - a[1]
    const uz = b[2] - a[2]
    const vx = c[0] - a[0]
    const vy = c[1] - a[1]
    const vz = c[2] - a[2]
    const right = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] > 0
    for (const p of right ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) {
      this.at.push(...p)
      this.normal.push(...n)
      this.colour.push(tint.r, tint.g, tint.b)
    }
  }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.at, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.normal, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colour, 3))
    g.computeBoundingSphere()
    return g
  }
}

const frac = (x: number) => x - Math.floor(x)

/** The same choice of building kind the wall shader makes, so the stonework matches the wall. */
function kindOf(seed: number) {
  const tower = seed >= 10000
  const dice = seed - (tower ? 10000 : 0)
  const k = frac(dice * 0.0001 * 37.31)
  if (tower) return k < 0.34 ? 6 : k < 0.58 ? 7 : k < 0.76 ? 8 : 2
  return k < 0.27 ? 0 : k < 0.4 ? 1 : k < 0.58 ? 2 : k < 0.68 ? 3 : k < 0.8 ? 4 : k < 0.9 ? 5 : k < 0.95 ? 6 : 8
}

const WALL_TINT = ['#8a4a36', '#6f4b38', '#b7a483', '#c9bda4', '#948d82', '#573c33', '#4a5360', '#9aa0a0', '#4e3a2a']
const TRIM_TINT = ['#bfae92', '#9a7a62', '#cbbb9a', '#ddd2bc', '#aaa396', '#948a7c', '#8f979e', '#b4baba', '#9a7c55']

/** Everything on the roofs within `reach` of the flight, where it is close enough to see. */
export function dressRoofs(roofs: Roof[], path: Vector3[], reach: number) {
  const r = rng(317)
  const stone = new Builder()
  const walls = WALL_TINT.map((c) => new Color(c).multiplyScalar(0.8))
  const trims = TRIM_TINT.map((c) => new Color(c))
  const tanks: Inst[] = []
  const coolers: Inst[] = []
  const sheds: Inst[] = []
  const pipes: Inst[] = []
  const lamps: Inst[] = []
  const masts: Inst[] = []

  for (const roof of roofs) {
    if (roof.area < 0.02) continue
    let near = Infinity
    for (const p of path) near = Math.min(near, Math.hypot(p.x - roof.x, p.z - roof.z))
    if (near > reach) continue
    const kind = kindOf(roof.seed)
    const glass = kind > 5
    const rim = outline(roof)
    const y = roof.y
    const lip = glass ? 0.022 : 0.04 + r() * 0.02
    const wide = glass ? 0.01 : 0.018
    const ledge = !glass && y > 0.35 && y < 8.5 ? (kind === 4 ? 0.012 : 0.022 + r() * 0.014) : 0
    for (const e of rim) {
      const n: P = [e.ox, 0, e.oz]
      const back: P = [-e.ox, 0, -e.oz]
      const on = (x: number, z: number, out: number, h: number): P => [x + e.ox * out, h, z + e.oz * out]
      const wall = walls[kind]
      const trim = trims[kind]
      stone.quad(on(e.ax, e.az, 0.004, y - 0.004), on(e.bx, e.bz, 0.004, y - 0.004), on(e.bx, e.bz, 0.004, y + lip), on(e.ax, e.az, 0.004, y + lip), n, wall)
      stone.quad(on(e.ax, e.az, 0.004, y + lip), on(e.bx, e.bz, 0.004, y + lip), on(e.bx, e.bz, -wide, y + lip), on(e.ax, e.az, -wide, y + lip), [0, 1, 0], trim)
      stone.quad(on(e.ax, e.az, -wide, y), on(e.bx, e.bz, -wide, y), on(e.bx, e.bz, -wide, y + lip), on(e.ax, e.az, -wide, y + lip), back, wall)
      if (ledge && near < reach * 0.72) {
        // carried a little past each end, so the corners close up
        const ex = ((e.bx - e.ax) / e.long) * ledge
        const ez = ((e.bz - e.az) / e.long) * ledge
        const ax = e.ax - ex
        const az = e.az - ez
        const bx = e.bx + ex
        const bz = e.bz + ez
        const high = y - 0.006
        const low = high - 0.034
        stone.quad(on(ax, az, ledge, low), on(bx, bz, ledge, low), on(bx, bz, ledge, high), on(ax, az, ledge, high), n, trim)
        stone.quad(on(ax, az, ledge, high), on(bx, bz, ledge, high), on(bx, bz, 0, high), on(ax, az, 0, high), [0, 1, 0], trim)
        stone.quad(on(ax, az, 0, low - 0.016), on(bx, bz, 0, low - 0.016), on(bx, bz, ledge, low), on(ax, az, ledge, low), [e.ox * 0.45, -0.9, e.oz * 0.45], wall)
      }
    }

    // a spot on the roof with at least `room` clear to the edge
    const place = (room: number): [number, number] | null => {
      const t = roof.tris
      for (let tries = 0; tries < 14; tries++) {
        const i = Math.floor(r() * (t.length / 6)) * 6
        let u = r()
        let v = r()
        if (u + v > 1) {
          u = 1 - u
          v = 1 - v
        }
        const x = t[i] + (t[i + 2] - t[i]) * u + (t[i + 4] - t[i]) * v
        const z = t[i + 1] + (t[i + 3] - t[i + 1]) * u + (t[i + 5] - t[i + 1]) * v
        const clear = rim.every((e) => {
          const k = Math.max(0, Math.min(1, ((x - e.ax) * (e.bx - e.ax) + (z - e.az) * (e.bz - e.az)) / (e.long * e.long)))
          return Math.hypot(x - e.ax - (e.bx - e.ax) * k, z - e.az - (e.bz - e.az) * k) > room
        })
        if (clear) return [x, z]
      }
      return null
    }
    const turn = r() * Math.PI
    if (!glass && kind !== 4 && y > 0.4 && y < 8 && roof.area > 0.1 && r() < 0.62) {
      const spot = place(0.1)
      const k = 0.75 + r() * 0.45
      if (spot) tanks.push({ p: [spot[0], y, spot[1]], s: [k, k, k], r: [0, r() * 6, 0] })
    }
    if (roof.area > 0.09 && r() < 0.75) {
      const spot = place(0.09)
      if (spot) sheds.push({ p: [spot[0], y + 0.05, spot[1]], s: [0.8 + r() * 0.8, 0.8 + r() * 0.7, 0.8 + r() * 0.5], r: [0, turn, 0], c: WALL_TINT[kind] })
    }
    if (near < reach * 0.8) {
      const units = Math.min(9, Math.floor(roof.area * 7 + r()))
      for (let i = 0; i < units; i++) {
        const spot = place(0.05)
        if (spot) coolers.push({ p: [spot[0], y + 0.021, spot[1]], s: [0.6 + r() * 0.7, 0.7 + r() * 0.6, 0.6 + r() * 0.6], r: [0, turn + (r() > 0.5 ? Math.PI / 2 : 0), 0] })
      }
      for (let i = 0; i < Math.min(6, Math.floor(roof.area * 5)); i++) {
        const spot = place(0.03)
        if (spot) pipes.push({ p: [spot[0], y + 0.025 + r() * 0.01, spot[1]], s: [1, 0.6 + r(), 1] })
      }
      if (r() < 0.2) {
        const spot = place(0.05)
        if (spot) lamps.push({ p: [spot[0], y + 0.012, spot[1]], s: [0.7 + r(), 1, 0.7 + r()], r: [0, turn, 0] })
      }
    }
    if (y > 6 && roof.area > 0.15 && r() < 0.45) {
      const spot = place(0.06)
      if (spot) masts.push({ p: [spot[0], y, spot[1]], s: [1, 0.6 + r() * 1.3, 1] })
    }
  }

  const rimMesh = new Mesh(stone.geometry(), underCitySky(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })))
  const lit = (color: string, roughness = 0.85, metalness = 0) => underCitySky(new MeshStandardMaterial({ color, roughness, metalness }))
  const painted = underCitySky(new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }))
  return [
    rimMesh,
    instanced(waterTank(), painted, tanks),
    instanced(cooler(), underCitySky(new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.45 })), coolers),
    instanced(new BoxGeometry(0.15, 0.1, 0.11), lit('#ffffff'), sheds),
    instanced(new CylinderGeometry(0.007, 0.007, 0.05, 6), lit('#6d7276', 0.5, 0.7), pipes),
    instanced(new BoxGeometry(0.09, 0.022, 0.06), new MeshBasicMaterial({ color: new Color(1.6, 1.05, 0.52), toneMapped: false }), lamps),
    instanced(mast(), lit('#8b9096', 0.45, 0.8), masts),
  ]
}

function tinted(geometry: BufferGeometry, colour: string) {
  const c = new Color(colour)
  const g = geometry.toNonIndexed()
  const n = g.attributes.position.count
  g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3))
  g.deleteAttribute('uv')
  return g
}

/** A cedar tank on steel legs, with its pointed lid and iron hoops. */
function waterTank() {
  const parts: BufferGeometry[] = []
  for (const x of [-0.045, 0.045])
    for (const z of [-0.045, 0.045]) parts.push(tinted(new BoxGeometry(0.008, 0.1, 0.008).translate(x, 0.05, z), '#2b2c2e'))
  for (const [w, d, x, z] of [[0.104, 0.005, 0, 0.045], [0.104, 0.005, 0, -0.045], [0.005, 0.104, 0.045, 0], [0.005, 0.104, -0.045, 0]])
    parts.push(tinted(new BoxGeometry(w, 0.006, d).translate(x, 0.05, z), '#2b2c2e'))
  parts.push(tinted(new BoxGeometry(0.13, 0.008, 0.13).translate(0, 0.104, 0), '#2b2c2e'))
  // staves: every other face a shade darker
  const barrel = tinted(new CylinderGeometry(0.066, 0.07, 0.135, 18, 1).translate(0, 0.176, 0), '#8a5f3e')
  const shade = barrel.attributes.color
  for (let i = 0; i < shade.count; i++) if (Math.floor(i / 6) % 2) shade.setXYZ(i, shade.getX(i) * 0.7, shade.getY(i) * 0.7, shade.getZ(i) * 0.7)
  parts.push(barrel)
  for (const y of [0.125, 0.158, 0.195, 0.232]) parts.push(tinted(new CylinderGeometry(0.0715, 0.0715, 0.004, 18, 1, true).translate(0, y, 0), '#202022'))
  parts.push(tinted(new ConeGeometry(0.078, 0.05, 18).translate(0, 0.269, 0), '#5a4535'))
  return mergeGeometries(parts)!
}

function cooler() {
  return mergeGeometries([
    tinted(new BoxGeometry(0.085, 0.04, 0.062), '#a9adaf'),
    tinted(new CylinderGeometry(0.022, 0.022, 0.006, 12).translate(-0.018, 0.022, 0), '#34383b'),
    tinted(new CylinderGeometry(0.014, 0.014, 0.006, 10).translate(0.024, 0.022, 0), '#34383b'),
    tinted(new BoxGeometry(0.012, 0.012, 0.11).translate(0.03, -0.012, 0.03), '#7b8083'),
  ])!
}

function mast() {
  const parts: BufferGeometry[] = [new CylinderGeometry(0.004, 0.011, 0.8, 6).translate(0, 0.4, 0)]
  for (const [y, w] of [[0.42, 0.09], [0.58, 0.065], [0.7, 0.04]]) parts.push(new BoxGeometry(w, 0.006, 0.006).translate(0, y, 0))
  return mergeGeometries(parts)!
}
