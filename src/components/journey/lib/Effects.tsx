import { useEffect, useMemo } from 'react'
import { quality } from './quality'
import { useFrame, useThree } from '@react-three/fiber'
import { stage } from './active'
import { HalfFloatType, Vector2, Vector3, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'

export type Glow = {
  strength: number
  radius: number
  threshold: number
  /** Colour leaned into the dark and bright parts of the picture. */
  shadows: [number, number, number]
  lights: [number, number, number]
  /** Sideways lens flare off bright lights. */
  streak: number
}

/** Final film look: colour grade, wide-lens streaks, a rush of blur on fast scrolls, vignette and grain. */
const Grade = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    rush: { value: 0 },
    streak: { value: 0 },
    veil: { value: 0 },
    veilZoom: { value: 0 },
    veilLight: { value: 0 },
    veilCloth: { value: 0 },
    sunAt: { value: new Vector2(0.5, 0.5) },
    shafts: { value: 0 },
    aspect: { value: 1 },
    shadows: { value: new Vector3(1, 1, 1) },
    lights: { value: new Vector3(1, 1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float rush;
    uniform float streak;
    uniform vec3 shadows;
    uniform vec3 lights;
    uniform float veil;
    uniform float veilZoom;
    uniform float veilLight;
    uniform float veilCloth;
    uniform float aspect;
    uniform vec2 sunAt;
    uniform float shafts;
    varying vec2 vUv;
    const vec3 LUMA = vec3(0.299, 0.587, 0.114);
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float billow(vec2 p) {
      float sum = 0.0;
      float size = 0.5;
      for (int i = 0; i < 5; i++) {
        sum += size * noise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p;
        size *= 0.5;
      }
      return sum;
    }
    void main() {
      vec2 d = vUv - 0.5;
      float edge = dot(d, d);
      // a trace of colour fringing toward the corners, like real glass
      vec2 split = d * edge * 0.0045;
      vec4 c = texture2D(tDiffuse, vUv);
      c.r = texture2D(tDiffuse, vUv + split).r;
      c.b = texture2D(tDiffuse, vUv - split).b;
      if (rush > 0.01) {
        vec3 trail = c.rgb;
        for (int i = 1; i <= 6; i++) trail += texture2D(tDiffuse, vUv - d * rush * 0.011 * float(i)).rgb;
        c.rgb = mix(c.rgb, trail / 7.0, smoothstep(0.015, 0.22, edge));
      }
      #ifdef FLARE
      // evening sun through the gaps: follow each pixel toward the sun and gather the bright sky on the way
      if (shafts > 0.01) {
        vec2 walk = (sunAt - vUv) / 36.0;
        vec2 at = vUv + walk * hash(vUv * 917.0 + fract(time));
        float gathered = 0.0;
        float weight = 1.0;
        for (int i = 0; i < 36; i++) {
          float bright = max(dot(texture2D(tDiffuse, at).rgb, LUMA) - 0.74, 0.0);
          gathered += bright * weight * smoothstep(0.6, 0.05, length((at - sunAt) * vec2(aspect, 1.0)));
          weight *= 0.955;
          at += walk;
        }
        c.rgb += vec3(1.0, 0.66, 0.36) * gathered * shafts * 0.1 * (1.0 - 0.55 * dot(c.rgb, LUMA));
      }
      float flare = 0.0;
      if (streak > 0.001) for (int i = 1; i <= 9; i++) {
        vec2 off = vec2(float(i) * 0.011, 0.0);
        float w = 1.0 - float(i) / 10.0;
        flare += w * (max(dot(texture2D(tDiffuse, vUv + off).rgb, LUMA) - 0.9, 0.0) + max(dot(texture2D(tDiffuse, vUv - off).rgb, LUMA) - 0.9, 0.0));
      }
      c.rgb += vec3(0.62, 0.74, 1.0) * flare * streak;
      #endif
      float lum = dot(c.rgb, LUMA);
      c.rgb *= mix(shadows, lights, smoothstep(0.08, 0.82, lum));
      vec3 k = clamp(c.rgb, 0.0, 1.0);
      c.rgb = mix(k, k * k * (3.0 - 2.0 * k), 0.2);
      c.rgb = mix(vec3(dot(c.rgb, LUMA)), c.rgb, 1.06);
      c.rgb *= mix(0.68, 1.0, smoothstep(0.88, 0.3, length(d * vec2(1.0, 0.92))));
      // flying into a cloud: it rushes at the lens, swallows the frame, then parts on the next scene
      if (veil > 0.001) {
        vec2 q = d * vec2(aspect, 1.0);
        float reach = length(q);
        float zoom = mix(4.2, 0.75, veilZoom);
        float n = billow(q * zoom + vec2(3.1, 1.7 - time * 0.04));
        float fine = billow(q * zoom * 2.3 - vec2(time * 0.06, 4.0));
        float cover = smoothstep(0.0, 0.42, veil * 1.95 + ((n * 0.72 + fine * 0.28) - 0.5) * 2.1 * (1.0 - veil) - 0.62 + (reach - 0.55) * 0.35 * (1.0 - veil));
        vec3 cloud = mix(vec3(0.66, 0.52, 0.62), vec3(1.0, 0.86, 0.76), smoothstep(0.3, 0.72, billow(q * zoom * 1.3 + vec2(0.18, 0.24) + 7.0)));
        cloud += vec3(0.1, 0.06, 0.02) * (1.0 - smoothstep(0.0, 0.9, reach));
        // walking into the light: it spreads out from the doorway
        float spread = smoothstep(0.0, 0.5, veil * 1.7 - reach * (1.0 - veil) * 1.5 - 0.06);
        vec3 warm = mix(vec3(0.93, 0.62, 0.32), vec3(1.0, 0.93, 0.78), 1.0 - smoothstep(0.0, 0.85, reach));
        // and the parachute: white sailcloth, with the soft folds and stitched seams of its panels
        float folds = billow(q * vec2(1.4, 3.1) + vec2(11.0, time * 0.16));
        float seams = 1.0 - 0.05 * (1.0 - smoothstep(0.0, 0.006, abs(fract((q.x + q.y * 0.1) * 2.3) - 0.5)));
        vec3 sail = vec3(0.945, 0.922, 0.878) * (0.9 + 0.17 * folds) * seams;
        float over = smoothstep(0.0, 0.5, veil * 1.8 - reach * (1.0 - veil) * 1.2 - 0.05);
        vec3 front = mix(mix(cloud, warm, veilLight), sail, veilCloth);
        c.rgb = mix(c.rgb, front, mix(mix(cover, spread, veilLight), over, veilCloth));
      }
      c.rgb += (fract(sin(dot(vUv + fract(time), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.02;
      gl_FragColor = c;
    }`,
}

/** Renders the scene with smooth edges and a glow around bright lights. */
export type Veil = { amount: number; zoom: number; light: number; cloth: number }
/** Where the sun sits on screen (0 to 1 across and up), and how strongly its rays show. */
export type Sunbeams = { x: number; y: number; amount: number }

type Props = {
  glow: { current: Glow }
  rush: { current: number }
  veil: { current: Veil }
  sun: { current: Sunbeams }
  /** The quality level; the passes are rebuilt when it changes. */
  level: string
}

export function Effects({ glow, rush, veil, sun, level }: Props) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)

  const fx = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: quality.msaa })
    const composer = new EffectComposer(gl, target)
    composer.addPass(new RenderPass(scene, camera))
    const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.4, 0.5, 0.9)
    // lighter levels skip the glow pass altogether
    if (quality.bloom) composer.addPass(bloom)
    composer.addPass(new OutputPass())
    const grade = new ShaderPass({ ...Grade, defines: quality.flare ? { FLARE: '' } : {} })
    composer.addPass(grade)
    return { composer, bloom, grade }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, level])

  useEffect(() => {
    fx.composer.setPixelRatio(dpr)
    fx.composer.setSize(size.width, size.height)
    // the glow is soft by nature, so it can be drawn at half resolution
    fx.bloom.setSize((size.width * dpr) / 2, (size.height * dpr) / 2)
  }, [fx, size, dpr])

  useEffect(() => () => fx.composer.dispose(), [fx])

  useFrame(({ clock }) => {
    // wait for the shaders, instead of freezing the page until they are done
    if (stage.compiling) return
    fx.bloom.strength = glow.current.strength
    fx.bloom.radius = glow.current.radius
    fx.bloom.threshold = glow.current.threshold
    fx.grade.uniforms.time.value = clock.elapsedTime
    fx.grade.uniforms.rush.value = rush.current
    fx.grade.uniforms.streak.value = glow.current.streak
    fx.grade.uniforms.veil.value = veil.current.amount
    fx.grade.uniforms.veilZoom.value = veil.current.zoom
    fx.grade.uniforms.veilLight.value = veil.current.light
    fx.grade.uniforms.veilCloth.value = veil.current.cloth
    fx.grade.uniforms.sunAt.value.set(sun.current.x, sun.current.y)
    fx.grade.uniforms.shafts.value = sun.current.amount
    fx.grade.uniforms.aspect.value = size.width / size.height
    fx.grade.uniforms.shadows.value.fromArray(glow.current.shadows)
    fx.grade.uniforms.lights.value.fromArray(glow.current.lights)
    fx.composer.render()
  }, 1)

  return null
}
