import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, PMREMGenerator, SRGBColorSpace, type Group } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { WoodBox } from '../components/journey/parts/WoodBox'

/*
 * Development only (/__box-studio): draws the story's wooden box on a clear background so its frames can be
 * saved as still pictures for the other pages. Run it from the browser console with window.__shootAll(),
 * then `node scripts/process-box-frames.mjs`. Same model, goods and finish as the room in the story.
 */

/** Frames of the lid opening, and of the shut box turning. */
const OPENING = 24
const TURNING = 16
/** Three-quarter view used while opening; the turn sweeps either side of facing you. */
const ANGLE = -0.42
const SWEEP = 0.62

type Pose = { open: number; turn: number }

function Studio({ pose, onReady }: { pose: { current: Pose }; onReady: (shoot: () => Promise<Blob>) => void }) {
  const { gl, scene, camera, invalidate } = useThree()
  const box = useRef<Group>(null)

  useMemo(() => {
    const pmrem = new PMREMGenerator(gl)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.55
    pmrem.dispose()
  }, [gl, scene])

  useEffect(() => {
    camera.lookAt(0, 0.25, 0)
    onReady(async () => {
      box.current!.rotation.y = pose.current.turn
      // a few frames so the lid, goods and shadows settle where they should
      for (let i = 0; i < 3; i++) {
        invalidate()
        await new Promise((r) => requestAnimationFrame(r))
        gl.render(scene, camera)
      }
      return new Promise<Blob>((resolve) => gl.domElement.toBlob((b) => resolve(b!), 'image/png'))
    })
  }, [camera, gl, scene, invalidate, onReady, pose])

  return (
    <>
      <hemisphereLight args={['#fff1dd', '#4a2e1c', 0.9]} />
      {/* the lamp over the table, warm, from above and in front */}
      <spotLight position={[0.9, 2.4, 1.6]} angle={0.5} penumbra={0.9} intensity={26} color="#ffdab0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
      <directionalLight position={[-1.6, 1.2, -1.2]} intensity={0.9} color="#c9d4ff" />
      <group ref={box}>
        <WoodBox city={0} filled shadow title="Your city" open={() => pose.current.open} />
      </group>
    </>
  )
}

export default function BoxStudio() {
  const pose = useRef<Pose>({ open: 0, turn: ANGLE })
  const [shoot, setShoot] = useState<null | (() => Promise<Blob>)>(null)
  const [log, setLog] = useState('Loading…')

  useEffect(() => {
    if (!shoot) return
    setLog('Ready. Run window.__shootAll() in the console.')
    const save = async (name: string) => {
      const blob = await shoot()
      await fetch(`/__box-frame?name=${name}`, { method: 'POST', body: blob })
    }
    const w = window as Window & { __shootAll?: () => Promise<string>; __preview?: (open: number, turn: number) => Promise<void> }
    w.__preview = async (open, turn) => {
      pose.current = { open, turn }
      await shoot()
    }
    w.__shootAll = async () => {
      // the first frames show everything once, for compiling; let them pass
      pose.current = { open: 0, turn: ANGLE }
      await shoot()
      await shoot()
      for (let i = 0; i < OPENING; i++) {
        pose.current = { open: i / (OPENING - 1), turn: ANGLE }
        await save(`open-${String(i).padStart(2, '0')}`)
        setLog(`Opening ${i + 1} / ${OPENING}`)
      }
      for (let i = 0; i < TURNING; i++) {
        pose.current = { open: 0, turn: -SWEEP + (2 * SWEEP * i) / (TURNING - 1) }
        await save(`turn-${String(i).padStart(2, '0')}`)
        setLog(`Turning ${i + 1} / ${TURNING}`)
      }
      setLog('Done.')
      return 'done'
    }
  }, [shoot])

  return (
    <div style={{ padding: '2rem', background: 'var(--ground)' }}>
      <p>{log}</p>
      <div style={{ width: 960, height: 720, background: 'var(--ground-raised)' }}>
        <Suspense fallback={null}>
          <Canvas
            shadows
            frameloop="demand"
            dpr={1}
            gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, toneMapping: ACESFilmicToneMapping, outputColorSpace: SRGBColorSpace }}
            camera={{ position: [0, 0.72, 1.32], fov: 30, near: 0.05, far: 20 }}
          >
            <Studio pose={pose} onReady={(s) => setShoot(() => s)} />
          </Canvas>
        </Suspense>
      </div>
    </div>
  )
}
