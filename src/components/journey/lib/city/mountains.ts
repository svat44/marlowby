/*
 * Mountains on the far horizon: three ranges ringing the whole city, each paler and bluer than the one in
 * front of it. They are real shapes, so they slide past one another as the camera climbs. Lower Manhattan
 * has no mountains. These are there for the picture.
 */
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, ShaderMaterial, Vector3 } from 'three'
import { NOISE_GLSL } from '../sky'
import { AIR_GLSL, cityAir } from './field'

/** The middle of the ring: downtown. */
const CENTRE = { x: -113, z: 0 }
const SUN_BEARING = Math.atan2(0.85, -0.52)

/** Smooth random values, the same every visit. */
function noise(x: number, z: number) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  let fx = x - ix
  let fz = z - iz
  fx *= fx * (3 - 2 * fx)
  fz *= fz * (3 - 2 * fz)
  const at = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return s - Math.floor(s)
  }
  const low = at(ix, iz) + (at(ix + 1, iz) - at(ix, iz)) * fx
  const high = at(ix, iz + 1) + (at(ix + 1, iz + 1) - at(ix, iz + 1)) * fx
  return low + (high - low) * fz
}

/** Sharp crests and branching gullies: each layer of detail grows mostly on the ridges already there. */
function ridged(x: number, z: number) {
  let sum = 0
  let size = 0.55
  let carry = 1
  for (let i = 0; i < 6; i++) {
    let n = 1 - Math.abs(noise(x, z) * 2 - 1)
    n *= n
    sum += n * size * carry
    carry = Math.min(1, n * 1.8)
    x = x * 2.13 + 11.7
    z = z * 2.13 + 3.9
    size *= 0.52
  }
  return sum
}

function range(from: number, to: number, high: number, seed: number) {
  const around = 1100
  const deep = 30
  const at = new Float32Array((around + 1) * (deep + 1) * 3)
  for (let j = 0; j <= deep; j++) {
    const v = j / deep
    for (let i = 0; i <= around; i++) {
      const bearing = ((i % around) / around) * Math.PI * 2
      const reach = from + (to - from) * v
      const x = Math.cos(bearing) * reach
      const z = Math.sin(bearing) * reach
      const warp = noise(x * 0.012 + seed, z * 0.012) * 2.2
      const crest = ridged(x * 0.017 + warp + seed, z * 0.017 + warp)
      // some stretches stand tall and others fall away, with a pass where the sun goes down
      const massif = 0.35 + 1.1 * noise(Math.cos(bearing) * 2.6 + seed * 3.1, Math.sin(bearing) * 2.6)
      const turn = Math.atan2(Math.sin(bearing - SUN_BEARING), Math.cos(bearing - SUN_BEARING))
      const pass = 1 - 0.68 * Math.exp(-((turn / 0.3) ** 2))
      const rise = Math.sin(Math.PI * v) ** 0.8
      const k = (j * (around + 1) + i) * 3
      at[k] = CENTRE.x + x
      at[k + 1] = -1.5 + high * rise * massif * pass * (0.12 + crest * 0.95)
      at[k + 2] = CENTRE.z + z
    }
  }
  const index: number[] = []
  for (let j = 0; j < deep; j++)
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i
      const b = a + around + 1
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(at, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function rock(distance: number, snowLine: number, high: number) {
  return new ShaderMaterial({
    uniforms: {
      ...cityAir,
      distance: { value: distance },
      snowLine: { value: snowLine },
      high: { value: high },
      forest: { value: new Color('#1d2a2a') },
      stone: { value: new Color('#5b4a4e') },
      sunDir: { value: new Vector3(-0.78, 0.36, 0.5).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      void main() {
        vP = (modelMatrix * vec4(position, 1.0)).xyz;
        vN = normal.y < 0.0 ? -normal : normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float distance, snowLine, high;
      uniform vec3 forest, stone, sunDir;
      varying vec3 vP;
      varying vec3 vN;
      ${NOISE_GLSL}
      ${AIR_GLSL}
      void main() {
        vec3 n = normalize(vN);
        float fine = mFbm(vP.xz * 0.35 + vP.y * 0.2);
        n = normalize(n + (vec3(mNoise(vP.xz * 0.9), 0.0, mNoise(vP.zx * 0.9 + 7.0)) - vec3(0.5, 0.0, 0.5)) * 0.7);
        float steep = 1.0 - n.y;
        vec3 ground = mix(forest, stone, smoothstep(high * 0.16, high * 0.5, vP.y + fine * 10.0) + steep * 0.25);
        ground *= 0.7 + 0.6 * fine;
        float snow = smoothstep(snowLine - 3.0, snowLine + 5.0, vP.y + (fine - 0.5) * 16.0) * smoothstep(0.62, 0.3, steep);
        ground = mix(ground, vec3(0.72, 0.74, 0.82), snow);
        float lit = max(dot(n, sunDir), 0.0);
        vec3 col = ground * (vec3(0.16, 0.19, 0.34) * (0.6 + 0.4 * n.y) + vec3(1.0, 0.55, 0.27) * lit * 1.9);
        /* the air between here and there: more of it low down, and with each range further off */
        vec3 ray = vP - cameraPosition;
        float sunward = max(dot(normalize(ray.xz), normalize(vec2(-0.52, 0.85))), 0.0);
        vec3 haze = mix(vec3(0.19, 0.2, 0.37), vec3(0.64, 0.31, 0.2), pow(sunward, 2.2));
        haze = mix(haze, vec3(1.0, 0.55, 0.27), pow(sunward, 14.0) * 0.65);
        float mist = exp(-max(vP.y, 0.0) / (high * 0.2));
        col = mix(col, haze, clamp(distance + (1.0 - distance) * mist * 0.85, 0.0, 0.97));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

export function mountains() {
  const group = new Group()
  for (const [from, to, high, seed, distance, snow] of [
    [262, 330, 24, 1.3, 0.34, 90],
    [345, 430, 46, 8.1, 0.47, 38],
    [445, 540, 72, 4.7, 0.6, 44],
  ]) {
    const mesh = new Mesh(range(from, to, high, seed), rock(distance, snow, high))
    mesh.frustumCulled = false
    group.add(mesh)
  }
  return group
}
