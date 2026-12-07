import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { CustomBlending, OneFactor, SrcAlphaFactor, ZeroFactor, Euler, MathUtils, Quaternion, Vector3, type Group, type Material, type Mesh, type MeshBasicMaterial, type PointLight } from 'three'
import type { MotionValue } from 'motion/react'
import { Carton } from './parts/Carton'
import { cityStream } from './lib/stream'
import { softDot } from './lib/textures'
import { SEQ, phase } from './introTimeline'

/*
 * The Marlowby box at the end of the opening footage, drawn the way the story's own city scene drew it
 * (JourneyScene.tsx, "the box that holds all of this"): the shipping box rises into the bottom-right corner, tilted
 * with its label toward us, and the city's light streams into it from across the picture (lib/stream.ts) with a glow
 * on its lid and a warm lamp. Then the view pans across to the box, which turns to face you; the light speeds up and
 * the camera dives into the MARLOWBY print until it fills the screen (the story's clouds then take over). The camera stays at the origin, so everything is placed as seen from it.
 */

const ease = (t: number) => 1 - Math.pow(1 - t, 3)
const inOut = (t: number) => t * t * (3 - 2 * t)
/**
 * This canvas is see-through (the footage shows behind it), and plain additive blending also raises its alpha.
 * A streak whose colour has faded to nothing would then still cover the picture and show up as a black dot.
 * Adding light only to the colour and leaving alpha alone makes it purely additive over whatever is behind.
 */
function lightOnly(m: Material) {
  m.blending = CustomBlending
  m.blendSrc = SrcAlphaFactor
  m.blendDst = OneFactor
  m.blendSrcAlpha = ZeroFactor
  m.blendDstAlpha = OneFactor
}

const SCALE = 1.12
/** Where the MARLOWBY print sits on the box once it faces us, from the box's middle, before scale (see parts/Carton.tsx). */
const PRINT = new Vector3(0.37, 0.005, 0.7245)
/** How far from the camera the print ends up: close enough that it fills the screen. */
const CLOSE = -0.8

function Scene({ playhead }: { playhead: MotionValue<number> }) {
  const hero = useRef<Group>(null)
  const glint = useRef<Mesh>(null)
  const lamp = useRef<PointLight>(null)
  const stream = useMemo(() => {
    const st = cityStream()
    st.object.traverse((o) => {
      const m = (o as Mesh).material as Material | undefined
      if (m) lightOnly(m)
    })
    return st
  }, [])
  const dot = useMemo(() => softDot(), [])
  const mouth = useMemo(() => new Vector3(), [])
  const spin = useMemo(() => new Quaternion(), [])
  const tilt = useMemo(() => new Euler(), [])
  /** The stream's own clock: it runs faster and faster as the camera dives in. */
  const flow = useRef(0)
  const last = useRef(0)

  useFrame(({ camera, size, clock }) => {
    const h = playhead.get()
    const dt = Math.min(clock.elapsedTime - last.current, 0.1)
    last.current = clock.elapsedTime
    const narrow = size.width / size.height < 0.9
    /** The box rises into view a while into the footage. */
    const show = ease(phase(h, SEQ.boxFrom, SEQ.boxFrom + 0.06))
    /** The city's light pouring in: builds with the rays and keeps going until the splash. */
    const pour = inOut(phase(h, SEQ.raysFrom, SEQ.fadeFrom + (SEQ.absorbFrom - SEQ.fadeFrom) * 0.3)) * (1 - inOut(phase(h, SEQ.splashFrom - 0.02, SEQ.splashFrom + 0.03)))
    const pan = inOut(phase(h, SEQ.panFrom, SEQ.zoomFrom))
    /** The dive into the print, gathering speed as it goes. */
    const dive = Math.pow(phase(h, SEQ.zoomFrom, SEQ.splashFrom), 2.4)
    const turned = phase(h, SEQ.boxFrom, SEQ.panFrom)

    flow.current += dt * (1 + 5 * inOut(phase(h, SEQ.panFrom, SEQ.splashFrom)))
    const bob = Math.sin(clock.elapsedTime) * 0.06 * (1 - dive)
    const x0 = MathUtils.lerp(narrow ? 0 : 2.0, 0, pan)
    const y0 = MathUtils.lerp((narrow ? -2.6 : -1.9) + show * 0.55 + bob, narrow ? -0.5 : -0.35, pan)
    const z0 = MathUtils.lerp(narrow ? -13 : -9, narrow ? -9.5 : -6.6, pan)
    // the dive: slide the box so the print comes to the middle of the screen, right up close
    const x = MathUtils.lerp(x0, -PRINT.x * SCALE, dive)
    const y = MathUtils.lerp(y0, -PRINT.y * SCALE, dive)
    const z = MathUtils.lerp(z0, CLOSE - PRINT.z * SCALE, dive)
    const g = hero.current
    if (g) {
      g.visible = show > 0.01
      g.position.set(x, y, z)
      // turned in the view's own frame, so its labelled side stays toward us; the pan squares it up to face the viewer
      tilt.set(MathUtils.lerp(MathUtils.lerp(0.3, 0.05, pan), 0, dive), MathUtils.lerp(-0.98 + turned * 0.62, -Math.PI / 2, pan), 0)
      g.quaternion.copy(spin.setFromEuler(tilt))
      g.scale.setScalar(SCALE * show)
    }
    // "all of this in one box": the city's light streams out of the picture and into the top of the box
    mouth.set(x, y + 1.2, z)
    stream.update(pour, mouth, flow.current, camera)
    if (glint.current) (glint.current.material as MeshBasicMaterial).opacity = pour * (0.75 + Math.sin(clock.elapsedTime * 7) * 0.08)
    // a soft key light so the box stands out against the skyline
    if (lamp.current) {
      lamp.current.position.set(narrow ? -1.6 : 0.2, 1.4, narrow ? -8.5 : -5)
      lamp.current.intensity = (55 * show + 25 * pour) * (1 - 0.3 * pan) * (1 + 1.2 * dive)
    }
  })

  return (
    <>
      <pointLight ref={lamp} color="#ffbd70" intensity={0} distance={9} decay={2} />
      <group ref={hero} visible={false}>
        <Carton centred />
        {/* the glow of everything going in through the top */}
        <mesh ref={glint} position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 3]} />
          <meshBasicMaterial ref={(m) => m && lightOnly(m)} map={dot} color="#ffc468" transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      <primitive object={stream.object} />
    </>
  )
}

export default function BoxStage({ playhead, active }: { playhead: MotionValue<number>; active: boolean }) {
  return (
    <Canvas
      className="journey__intro-box"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 0], fov: 48, near: 0.05, far: 80 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      <hemisphereLight args={['#9c9cda', '#5e382a', 1.3]} />
      <directionalLight position={[3, 4, 2]} intensity={4.5} color="#ffa656" />
      <Suspense fallback={null}>
        <Scene playhead={playhead} />
      </Suspense>
    </Canvas>
  )
}
