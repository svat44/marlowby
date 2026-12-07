import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { stage } from '../lib/active'
import { useGLTF, useTexture } from '@react-three/drei'
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion,
  SphereGeometry, Sprite, SRGBColorSpace, SpriteMaterial, Vector3, type Group, type Material, type Texture,
} from 'three'
import city from '../data/city-meta.json'
import { CITY_SUN } from './sun'
import { dressRoofs, readRoofs } from '../lib/city/detail'
import { buildingMaterial } from '../lib/city/facade'
import { AIR_GLSL, buildCityField, cityAir, HAZE_FOG, shadeLighting, underCitySky } from '../lib/city/field'
import { pieces } from '../lib/model'
import { NOISE_GLSL } from '../lib/sky'
import { puff, softDot } from '../lib/textures'
import { instanced, rng, type Inst } from '../lib/util'
import { AVENUE_DIR, AVENUE_START, CITY_ROUTE } from '../path'
import { foliage, type Clump } from '../parts/foliage'

/*
 * Lower Manhattan at golden hour. The buildings and the street plan are "New York (Brooklyn, Lower
 * Manhattan), USA" by jack.simmons, and the cars are by 3D Error 404 and MoiDev. See docs/CREDITS.md.
 * The model comes without any surfaces, so the windows, roofs, streets and water are all painted here.
 */
const BUILDINGS = '/models/nyc-lower-manhattan.glb'
const PLAN = '/models/nyc-plan.webp'
/** USGS aerial photographs (public domain), lined up with the street plan: the plan's own patch, and the city around it. */
const AERIAL = '/models/nyc-aerial.jpg'
const AERIAL_WIDE = '/models/nyc-aerial-wide.webp'
/** The ground runs this far each way, and the wide photograph covers all of it. */
const GROUND = 1300
const HATCHBACK = '/models/car-hatchback.glb'
const TAXI = '/models/car-taxi.glb'

export { CITY_SUN }

const SIDE = new Vector3(AVENUE_DIR.z, 0, -AVENUE_DIR.x)
/** A point `along` the avenue and `across` it (positive is the left of the way we fly). */
const onAvenue = (along: number, across: number, y = 0, out = new Vector3()) =>
  out.copy(AVENUE_START).addScaledVector(AVENUE_DIR, along).addScaledVector(SIDE, across).setY(y)
const HEADING = Math.atan2(AVENUE_DIR.x, AVENUE_DIR.z)

/* ---------- surfaces ---------- */

/** The real city from the air, with the streets lit and the water rippling, read from the street plan. */
function groundMaterial(plan: Texture, aerial: Texture, wide: Texture) {
  const material = new MeshStandardMaterial({ roughness: 0.9, metalness: 0 })
  const time = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.plan = { value: plan }
    shader.uniforms.aerial = { value: aerial }
    shader.uniforms.wide = { value: wide }
    shader.uniforms.time = time
    shader.uniforms.span = { value: [city.size[0], city.size[1]] }
    shader.uniforms.sunWay = { value: new Vector3(...CITY_SUN).normalize() }
    Object.assign(shader.uniforms, cityAir)
    shader.vertexShader =
      'varying vec3 vW;\n' +
      shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader =
      `uniform sampler2D plan;\nuniform sampler2D aerial;\nuniform sampler2D wide;\nuniform float time;\nuniform vec2 span;\nuniform vec3 sunWay;\n#define vAir vW\nvarying vec3 vW;\n${NOISE_GLSL}\n${AIR_GLSL}\n` +
      shader.fragmentShader
        .replace('#include <lights_fragment_end>', shadeLighting('vW', 'vec3(0.0, 0.3, 0.0)'))
        .replace('#include <fog_fragment>', HAZE_FOG)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 at = vW.xz / span + 0.5;
           vec4 map = texture2D(plan, clamp(at, 0.001, 0.999));
           // the wide photograph carries its own land mask in its alpha
           vec4 around = texture2D(wide, vW.xz / ${GROUND.toFixed(1)} + 0.5);
           vec2 edge = min(at, 1.0 - at);
           float inside = smoothstep(0.0, 0.025, min(edge.x, edge.y));
           vec3 photo = mix(around.rgb, texture2D(aerial, clamp(at, 0.001, 0.999)).rgb, inside);
           float dry = mix(smoothstep(0.3, 0.7, around.a), smoothstep(0.35, 0.65, map.g), inside);
           float street = map.r * dry * inside;
           float fine = clamp(1.4 - length(fwidth(vW.xz)) * 5.0, 0.0, 1.0);
           // photographed at midday: tone it down, so the evening light does the lighting
           vec3 ground = photo * vec3(0.78, 0.74, 0.7);
           ground = mix(ground, ground * 0.55, smoothstep(0.12, 0.7, street) * 0.6);
           float swell = mNoise(vW.xz * 0.12 + time * 0.03);
           vec3 sea = mix(vec3(0.006, 0.026, 0.045), vec3(0.018, 0.05, 0.068), swell);
           // a pale line where the water meets the sea walls
           float shore = smoothstep(0.08, 0.35, map.g) * (1.0 - dry) * inside;
           sea = mix(sea, vec3(0.1, 0.13, 0.14), shore * 0.7);
           diffuseColor.rgb = mix(sea, ground, dry);`,
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(0.14, 0.93, dry);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(0.42, 0.0, dry);')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
           if (dry < 0.5) {
             vec2 w1 = vW.xz * 1.35 + vec2(time * 0.32, time * 0.2);
             vec2 w2 = vW.xz * 3.6 - vec2(time * 0.26, -time * 0.34);
             float e = 0.12;
             vec2 slope = vec2(mNoise(w1 + vec2(e, 0.0)) - mNoise(w1 - vec2(e, 0.0)), mNoise(w1 + vec2(0.0, e)) - mNoise(w1 - vec2(0.0, e)));
             slope += 0.6 * vec2(mNoise(w2 + vec2(e, 0.0)) - mNoise(w2 - vec2(e, 0.0)), mNoise(w2 + vec2(0.0, e)) - mNoise(w2 - vec2(0.0, e)));
             slope *= clamp(1.3 - length(fwidth(vW.xz)) * 1.6, 0.2, 1.0);
             normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x * 0.55, 1.0, -slope.y * 0.55)), 0.0)).xyz);
           }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           // sodium lamps strung along every street
           float beads = mix(0.55, smoothstep(0.42, 0.8, mNoise(vW.xz * 7.5)) * 1.7, fine);
           totalEmissiveRadiance += vec3(1.0, 0.53, 0.18) * smoothstep(0.16, 0.85, street) * (0.1 + beads * 0.5);
           // the sun's road across the water, broken into glints
           vec3 world = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
           vec3 bounce = reflect(normalize(vW - cameraPosition), world);
           float glint = max(dot(bounce, sunWay), 0.0);
           totalEmissiveRadiance += vec3(1.0, 0.55, 0.24) * (pow(glint, 260.0) * 2.6 + pow(glint, 26.0) * 0.16) * (1.0 - dry);`,
        )
  }
  return { material, time }
}

/* ---------- the avenue itself ---------- */

function avenueMaterial() {
  const material = new MeshStandardMaterial({ roughness: 0.75 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 vRoad;\n' +
      shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRoad = position.xy;')
    shader.fragmentShader =
      `varying vec2 vRoad;\n${NOISE_GLSL}\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float x = abs(vRoad.x);
           float y = vRoad.y;
           float aw = fwidth(vRoad.x) + 0.001;
           float walk = smoothstep(0.47, 0.47 + aw, x);
           vec3 tar = vec3(0.032, 0.033, 0.04) + 0.02 * mNoise(vRoad * 26.0) + 0.014 * mNoise(vRoad * 3.0);
           vec3 slab = vec3(0.2, 0.175, 0.155) + 0.04 * mNoise(vRoad * 18.0);
           slab *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, 0.06, abs(fract(y * 6.0) - 0.5)));
           diffuseColor.rgb = mix(tar, slab, walk);
           float centre = 1.0 - smoothstep(0.006, 0.006 + aw, abs(x - 0.014));
           float dashes = (1.0 - smoothstep(0.005, 0.005 + aw, abs(x - 0.24))) * step(0.5, fract(y * 3.2));
           float block = abs(fract(y / 4.0) - 0.5) * 4.0;
           float zebra = step(0.5, fract(vRoad.x * 15.0)) * (1.0 - smoothstep(0.1, 0.12, abs(block - 0.16))) * (1.0 - walk);
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.46, 0.06), centre * (1.0 - walk));
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.58, 0.54), max(dashes, zebra));`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           float pool = exp(-length(vec2(abs(vRoad.x) - 0.5, (fract(vRoad.y * 1.25) - 0.5) / 1.25)) * 9.0);
           totalEmissiveRadiance += vec3(1.0, 0.58, 0.22) * pool * 0.55;`,
        )
  }
  return material
}

/** The street the flight begins along: markings, curbs, lamps, signals and trees. */
function Avenue() {
  const built = useMemo(() => {
    const road = new Mesh(new PlaneGeometry(1.3, 76), underCitySky(avenueMaterial()))
    // laid flat first, then turned to run along the avenue
    road.rotation.set(-Math.PI / 2, HEADING + Math.PI, 0, 'YXZ')
    onAvenue(30, 0, 0.016, road.position)
    const turn: [number, number, number] = [0, HEADING, 0]
    const posts: Inst[] = []
    const arms: Inst[] = []
    const heads: Inst[] = []
    const lenses: Inst[] = []
    const curbs: Inst[] = []
    const trunks: Inst[] = []
    const signals: Inst[] = []
    const eyes: Inst[] = []
    const crowns: Clump[] = []
    const halos: number[] = []
    const r = rng(23)
    for (let d = -7; d < 62; d += 1.15)
      for (const side of [-0.52, 0.52]) {
        const inward = side > 0 ? -1 : 1
        const foot = onAvenue(d, side, 0)
        posts.push({ p: [foot.x, 0.19, foot.z] })
        const arm = onAvenue(d, side + inward * 0.05, 0)
        arms.push({ p: [arm.x, 0.378, arm.z], r: turn })
        const head = onAvenue(d, side + inward * 0.105, 0)
        heads.push({ p: [head.x, 0.37, head.z], r: turn })
        lenses.push({ p: [head.x, 0.362, head.z], r: turn })
        halos.push(head.x, 0.356, head.z)
        const at = onAvenue(d + 0.55 + (r() - 0.5) * 0.2, side * 1.08, 0)
        if (r() > 0.16) {
          const k = 0.8 + r() * 0.45
          trunks.push({ p: [at.x, 0.075 * k, at.z], s: [k, k, k] })
          crowns.push({ at: [at.x, 0.2 * k, at.z], size: [0.12 * k, 0.1 * k, 0.12 * k], cards: 70, card: 0.07 * k })
        }
      }
    for (let d = -7; d < 62; d += 2)
      for (const side of [-0.48, 0.48]) {
        const at = onAvenue(d, side, 0)
        curbs.push({ p: [at.x, 0.022, at.z], r: turn })
      }
    for (let d = -2; d < 60; d += 4)
      for (const side of [-0.49, 0.49]) {
        const at = onAvenue(d + 0.22, side, 0)
        signals.push({ p: [at.x, 0.235, at.z], r: turn })
        const eye = onAvenue(d + 0.2, side, 0)
        eyes.push({ p: [eye.x, side > 0 ? 0.272 : 0.244, eye.z], c: side > 0 ? '#ff3320' : '#35ff8a' })
        posts.push({ p: [at.x, 0.12, at.z], s: [1, 0.6, 1] })
      }
    const iron = underCitySky(new MeshStandardMaterial({ color: '#1d2224', roughness: 0.5, metalness: 0.7 }))
    const stone = underCitySky(new MeshStandardMaterial({ color: '#8d867c', roughness: 0.9 }))
    const leaves = foliage(crowns, 24)
    const leaf = leaves.material as MeshStandardMaterial
    leaf.color.set('#d8bd72')
    leaf.emissiveIntensity = 0.1
    underCitySky(leaf)
    leaves.castShadow = false
    const glow = new Points(
      new BufferGeometry().setAttribute('position', new Float32BufferAttribute(halos, 3)),
      new PointsMaterial({ map: softDot(), color: new Color(1.5, 0.82, 0.34), size: 0.14, transparent: true, depthWrite: false, blending: AdditiveBlending }),
    )
    return [
      road,
      instanced(new CylinderGeometry(0.005, 0.009, 0.38, 6), iron, posts),
      instanced(new BoxGeometry(0.11, 0.007, 0.007), iron, arms),
      instanced(new BoxGeometry(0.04, 0.014, 0.022), iron, heads),
      instanced(new BoxGeometry(0.03, 0.004, 0.017), new MeshBasicMaterial({ color: new Color(8, 4.9, 2.1), toneMapped: false }), lenses),
      instanced(new BoxGeometry(0.026, 0.07, 0.022), iron, signals),
      instanced(new SphereGeometry(0.008, 8, 6), new MeshBasicMaterial({ toneMapped: false }), eyes),
      instanced(new BoxGeometry(0.028, 0.016, 2), stone, curbs),
      instanced(new CylinderGeometry(0.007, 0.012, 0.15, 6), underCitySky(new MeshStandardMaterial({ color: '#3d2c20', roughness: 1 })), trunks),
      leaves,
      glow,
    ]
  }, [])
  return (
    <>
      {built.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
    </>
  )
}

/** Steam rising from the manholes, the way it does all over Manhattan. */
function Steam() {
  const { puffs, group } = useMemo(() => {
    const r = rng(61)
    const vents = [[1.2, 0.2], [4.6, -0.24], [8.3, 0.3], [12.9, -0.12], [17.4, 0.16]]
    const puffs = vents.flatMap(([along, across]) =>
      Array.from({ length: 11 }, (_, i) => {
        const material = new SpriteMaterial({ map: puff(i % 4), color: '#ffdcc4', transparent: true, depthWrite: false, opacity: 0 })
        return { sprite: new Sprite(material), foot: onAvenue(along, across, 0.03), phase: i / 11 + r() * 0.05, drift: r() - 0.5 }
      }),
    )
    return { puffs, group: puffs.map((p) => p.sprite) }
  }, [])
  useFrame(({ clock }) => {
    if (stage.set !== 0) return
    for (const p of puffs) {
      const age = (clock.elapsedTime * 0.17 + p.phase) % 1
      p.sprite.position.set(p.foot.x + (p.drift * 0.2 + 0.16) * age, p.foot.y + age * 0.55, p.foot.z + p.drift * 0.14 * age)
      p.sprite.scale.setScalar(0.05 + age * 0.3)
      p.sprite.material.opacity = Math.sin(age * Math.PI) ** 1.4 * 0.2
    }
  })
  return (
    <>
      {group.map((sprite) => (
        <primitive key={sprite.uuid} object={sprite} />
      ))}
    </>
  )
}

type Car = { across: number; offset: number; speed: number; way: 1 | -1 }

const FROM = -7
const SPAN = 66

/** One car model driven by many cars: each of its parts is drawn once for the whole fleet. */
function Fleet({ url, cars, length, noseUp }: { url: string; cars: Car[]; length: number; noseUp: 1 | -1 }) {
  const { scene } = useGLTF(url)
  const { meshes, group } = useMemo(() => {
    const parts = pieces(scene)
    const all = parts.reduce((box, part) => box.union(part.geometry.boundingBox!), parts[0].geometry.boundingBox!.clone())
    const size = all.getSize(new Vector3())
    const middle = all.getCenter(new Vector3())
    // stand it on its wheels at the real length, nose toward +z
    const fit = new Matrix4()
      .makeRotationY(noseUp > 0 ? 0 : Math.PI)
      .multiply(new Matrix4().makeScale(length / size.z, length / size.z, length / size.z))
      .multiply(new Matrix4().makeTranslation(-middle.x, -all.min.y, -middle.z))
    const lit = new Map<Material, Material>()
    const meshes = parts.map((part) => {
      let material = lit.get(part.material)
      if (!material) lit.set(part.material, (material = underCitySky(part.material.clone())))
      const mesh = new InstancedMesh(part.geometry.applyMatrix4(fit), material, cars.length)
      mesh.frustumCulled = false
      return mesh
    })
    return { meshes, group: meshes }
  }, [scene, cars.length, length, noseUp])
  const lights = useRef<Group>(null)
  const glow = useMemo(
    () => ({
      shape: new BoxGeometry(length * 0.3, length * 0.045, length * 0.02),
      head: new MeshBasicMaterial({ color: new Color(6, 5, 3.4), toneMapped: false }),
      tail: new MeshBasicMaterial({ color: new Color(5, 0.3, 0.12), toneMapped: false }),
    }),
    [length],
  )
  const work = useMemo(() => ({ m: new Matrix4(), q: new Quaternion(), at: new Vector3(), one: new Vector3(1, 1, 1), up: new Vector3(0, 1, 0) }), [])
  const heads = useRef<InstancedMesh>(null)
  const tails = useRef<InstancedMesh>(null)

  useFrame(({ clock }) => {
    if (stage.set !== 0) return
    cars.forEach((car, i) => {
      const along = FROM + ((((car.offset + clock.elapsedTime * car.speed * car.way) % SPAN) + SPAN) % SPAN)
      onAvenue(along, car.across, 0.022, work.at)
      work.q.setFromAxisAngle(work.up, car.way > 0 ? HEADING : HEADING + Math.PI)
      work.m.compose(work.at, work.q, work.one)
      group.forEach((mesh) => mesh.setMatrixAt(i, work.m))
      for (const [mesh, end] of [[heads.current, 0.5], [tails.current, -0.5]] as const) {
        onAvenue(along + end * length * car.way, car.across, 0.022 + length * 0.13, work.at)
        work.m.compose(work.at, work.q, work.one)
        mesh?.setMatrixAt(i, work.m)
      }
    })
    for (const mesh of [...group, heads.current, tails.current]) if (mesh) mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={lights}>
      {meshes.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
      <instancedMesh ref={heads} args={[glow.shape, glow.head, cars.length]} frustumCulled={false} />
      <instancedMesh ref={tails} args={[glow.shape, glow.tail, cars.length]} frustumCulled={false} />
    </group>
  )
}

function Cars() {
  const fleets = useMemo(() => {
    const r = rng(57)
    const white: Car[] = []
    const yellow: Car[] = []
    // we keep to the right, the way New York does
    for (const [across, way] of [[-0.36, 1], [-0.13, 1], [0.13, -1], [0.36, -1]] as const) {
      const speed = 0.85 + r() * 0.6
      for (let i = 0; i < 11; i++) {
        const car: Car = { across, way, speed, offset: (i / 11) * SPAN + r() * 3.2 }
        ;(i % 3 === 1 && white.length < 12 ? white : yellow).push(car)
      }
    }
    return { white, yellow }
  }, [])
  return (
    <>
      <Fleet url={HATCHBACK} cars={fleets.white} length={0.26} noseUp={1} />
      <Fleet url={TAXI} cars={fleets.yellow} length={0.27} noseUp={1} />
    </>
  )
}

/** Headlights and tail lights running along streets all over town, seen from the climb. */
function CityLights() {
  const { points, runs, at } = useMemo(() => {
    const r = rng(90)
    const runs = Array.from({ length: 1100 }, () => {
      const [ax, az, bx, bz] = city.lanes[Math.floor(r() * city.lanes.length)]
      return { ax, az, bx, bz, phase: r(), pace: (0.5 + r()) / Math.max(1, Math.hypot(bx - ax, bz - az)), red: r() > 0.55 }
    })
    const at = new BufferAttribute(new Float32Array(runs.length * 3), 3)
    const colour = new Float32BufferAttribute(runs.flatMap((run) => (run.red ? [1.6, 0.16, 0.07] : [1.7, 1.35, 0.85])), 3)
    const geometry = new BufferGeometry().setAttribute('position', at).setAttribute('color', colour)
    const points = new Points(
      geometry,
      new PointsMaterial({ map: softDot(), size: 0.17, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }),
    )
    points.frustumCulled = false
    return { points, runs, at }
  }, [])
  useFrame(({ clock }) => {
    if (stage.set !== 0) return
    runs.forEach((run, i) => {
      const u = (run.phase + clock.elapsedTime * run.pace) % 1
      at.setXYZ(i, run.ax + (run.bx - run.ax) * u, 0.075, run.az + (run.bz - run.az) * u)
    })
    at.needsUpdate = true
  })
  return <primitive object={points} />
}

/** A small flock crossing the sunset, for a sense of height and scale. */
function Birds() {
  const flock = useRef<Group>(null)
  const { wing, birds } = useMemo(() => {
    const wing = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, 0, 0.07, 0.34, 0, -0.07, 0, 0, -0.06], 3))
    const r = rng(19)
    const birds = Array.from({ length: 15 }, (_, i) => ({
      at: [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.62 + r() * 0.3, r() * 0.7, Math.ceil(i / 2) * 0.55 + r() * 0.4] as [number, number, number],
      beat: r() * 6,
    }))
    return { wing, birds }
  }, [])
  useFrame(({ clock }) => {
    if (stage.set !== 0) return
    const t = clock.elapsedTime
    flock.current!.position.set(-121 + ((t * 0.9 + 12) % 34), 19 + Math.sin(t * 0.4) * 0.4, 6)
    flock.current!.children.forEach((bird, i) => {
      const lift = Math.sin(t * 7.5 + birds[i].beat) * 0.55
      bird.children[0].rotation.z = lift
      bird.children[1].rotation.z = -lift
    })
  })
  return (
    <group ref={flock}>
      {birds.map((bird, i) => (
        <group key={i} position={bird.at} rotation={[0, Math.PI / 2, 0]} scale={0.55}>
          {[1, -1].map((side) => (
            <group key={side}>
              <mesh geometry={wing} scale={[side, 1, 1]}>
                <meshBasicMaterial color="#241a22" side={DoubleSide} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  )
}

export function CityScene() {
  const { scene } = useGLTF(BUILDINGS)
  const [plan, aerial, wide] = useTexture([PLAN, AERIAL, AERIAL_WIDE])

  const built = useMemo(() => {
    for (const map of [plan, aerial, wide]) {
      map.flipY = false
      map.anisotropy = 8
      map.needsUpdate = true
    }
    aerial.colorSpace = wide.colorSpace = SRGBColorSpace
    const stone = buildingMaterial()
    const model = scene.clone()
    // the sun's shadows, then the rims, ledges and water tanks, all read from the roofs
    const { flat, roofs } = readRoofs(model)
    buildCityField(flat)
    const roofline = dressRoofs(roofs, CITY_ROUTE.getSpacedPoints(70), 24)
    // red lamps on the highest point of the tallest towers
    model.updateMatrixWorld(true)
    const tops = new Map<number, Vector3>()
    const point = new Vector3()
    model.traverse((o) => {
      if (!(o instanceof Mesh)) return
      o.material = stone
      const at = o.geometry.attributes.position
      const tags = o.geometry.attributes._seed
      for (let i = 0; i < at.count; i++) {
        const tag = tags.getX(i)
        if (tag < 10000) continue
        point.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld)
        const best = tops.get(tag)
        if (!best) tops.set(tag, point.clone())
        else if (point.y > best.y) best.copy(point)
      }
    })
    const beacons = [...tops.values()].filter((top) => top.y > 7.5).flatMap((top) => [top.x, top.y + 0.07, top.z])
    const red = new Points(
      new BufferGeometry().setAttribute('position', new Float32BufferAttribute(beacons, 3)),
      new PointsMaterial({ map: softDot(), color: new Color(5, 0.6, 0.3), size: 0.36, transparent: true, depthWrite: false, blending: AdditiveBlending }),
    )
    return { model, red, roofline, ground: groundMaterial(plan, aerial, wide), plane: new PlaneGeometry(GROUND, GROUND) }
  }, [scene, plan, aerial, wide])

  useFrame(({ clock }) => {
    if (stage.set !== 0) return
    built.ground.time.value = clock.elapsedTime
    ;(built.red.material as PointsMaterial).opacity = 0.35 + 0.65 * Math.max(0, Math.sin(clock.elapsedTime * 2.4)) ** 6
  })

  return (
    <group>
      <mesh geometry={built.plane} material={built.ground.material} rotation={[-Math.PI / 2, 0, 0]} />
      <primitive object={built.model} />
      <primitive object={built.red} />
      {built.roofline.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      <Avenue />
      <Steam />
      <Cars />
      <CityLights />
      <Birds />
    </group>
  )
}

useGLTF.preload(BUILDINGS)
useGLTF.preload(HATCHBACK)
useGLTF.preload(TAXI)
useTexture.preload([PLAN, AERIAL, AERIAL_WIDE])
