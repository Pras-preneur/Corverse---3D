// The Home page story: a desktop PC that opens up, down to the inside of one CPU core.
import { lazy, Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3 } from 'three'
import CoreDie from './chip/CoreDie.jsx'
import Studio from './chip/Studio.jsx'
import Motherboard, { Socket } from './pc/Motherboard.jsx'
import { Case, Cooler, Desk, GlassPanel, GraphicsCard, PowerSupply } from './pc/Case.jsx'
import { castShadows } from './shadows.js'
import { lidTexture, siliconTexture } from './chip/textures.js'
import { box } from './shared.js'

const Effects = lazy(() => import('./Effects.jsx'))

// 0 before `from`, 1 after `to`, eased in between.
const stage = (p, from, to) => MathUtils.smoothstep(p, from, to)

// Four cores above and four below the shared cache.
const SLOTS = [-1, 1].flatMap((row) => [0, 1, 2, 3].map((column) => [(column - 1.5) * 1.34, row * 1.12]))
const CORE_SCALE = 0.68
const FOCUS = 5 // the core the camera dives into
const DIE_TOP = 0.3

const Slab = ({ position, scale, children }) => (
  <mesh geometry={box} position={position} scale={scale}>{children}</mesh>
)

const Gold = () => <meshStandardMaterial color="#d8ae55" metalness={1} roughness={0.28} />

function Substrate() {
  const parts = useMemo(() => {
    const capacitors = []
    const pads = []
    for (let i = -7; i <= 7; i++) {
      for (const edge of [-3.72, 3.72]) {
        capacitors.push([i * 0.42, edge])
        if (Math.abs(i) < 7) capacitors.push([edge, i * 0.42])
      }
    }
    for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (Math.abs(x) > 2 || Math.abs(z) > 2) pads.push([x * 0.4, z * 0.4])
    return { capacitors, pads }
  }, [])
  return (
    <group>
      <Slab position={[0, -0.16, 0]} scale={[8.2, 0.26, 8.2]}>
        <meshStandardMaterial color="#1d5a40" metalness={0.25} roughness={0.55} />
      </Slab>
      {parts.capacitors.map(([x, z], i) => (
        <group key={i} position={[x, 0.04, z]} rotation={[0, Math.abs(z) > 3.6 ? 0 : Math.PI / 2, 0]}>
          <Slab scale={[0.17, 0.12, 0.26]}><meshStandardMaterial color="#8a6a43" roughness={0.6} /></Slab>
          <Slab position={[0, 0, 0.15]} scale={[0.18, 0.13, 0.07]}><meshStandardMaterial color="#d9dde3" metalness={1} roughness={0.3} /></Slab>
          <Slab position={[0, 0, -0.15]} scale={[0.18, 0.13, 0.07]}><meshStandardMaterial color="#d9dde3" metalness={1} roughness={0.3} /></Slab>
        </group>
      ))}
      {/* Contact pads underneath */}
      {parts.pads.map(([x, z], i) => (
        <Slab key={i} position={[x, -0.3, z]} scale={[0.2, 0.03, 0.2]}><Gold /></Slab>
      ))}
    </group>
  )
}

// Where the camera is at each point of the scroll: [progress, position, looking at].
const CORE = [SLOTS[FOCUS][0], 0.3, SLOTS[FOCUS][1]]
const CORE_EYE = [SLOTS[FOCUS][0], 3.15, SLOTS[FOCUS][1] + 2.2]
const SHOTS = [
  [0, [52, 18, 158], [20, -10, 6]],
  [0.08, [38, 12, 140], [18, -10, 6]],
  [0.17, [12, 4, 98], [5, -8, 4]],
  [0.23, [6, 4, 92], [3, -8, 3]],
  [0.35, [0, 42, 34], [0, 0, 3]],
  [0.45, [0, 26, 27], [0, 2, 1]],
  [0.56, [0, 15, 17], [0, 0, 0]],
  [0.62, [-2, 9.5, 13], [0, 1, 0]],
  [0.68, [-1.5, 9.6, 10.5], [0, 0.6, 0]],
  [0.76, [0, 9.4, 4.4], [0, 0.3, 0]],
  [0.88, CORE_EYE, CORE],
  [1, CORE_EYE, CORE],
]

function frameShot(p, eye, look) {
  let i = 0
  while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++
  const [from, to] = [SHOTS[i], SHOTS[i + 1]]
  const t = stage(p, from[0], to[0])
  eye.set(...from[1]).lerp({ x: to[1][0], y: to[1][1], z: to[1][2] }, t)
  look.set(...from[2]).lerp({ x: to[2][0], y: to[2][1], z: to[2][2] }, t)
}

// The room, the PC and everything that comes off it before the processor is bare.
function Computer({ shown }) {
  const rig = useRef()
  const desk = useRef()
  const shell = useRef()
  const glass = useRef()
  const card = useRef()
  const cooler = useRef()
  const board = useRef()
  const plate = useRef()
  const lever = useRef()

  useFrame(() => {
    const p = shown.current
    // The PC stands upright, then tips over so we look straight down at the board.
    rig.current.rotation.x = (Math.PI / 2) * (1 - stage(p, 0.23, 0.35))

    const slide = stage(p, 0.09, 0.18)
    glass.current.position.set(slide * 55, slide * 8, 0)
    glass.current.visible = slide < 0.99

    const sink = stage(p, 0.23, 0.34)
    desk.current.position.y = -sink * 110
    desk.current.visible = sink < 0.99
    shell.current.position.y = -sink * 70
    shell.current.visible = sink < 0.99

    const out = stage(p, 0.27, 0.38)
    card.current.position.set(-out * 18, out * 26, out * 24)
    card.current.visible = out < 0.99

    const off = stage(p, 0.37, 0.48)
    cooler.current.position.set(off * 20, off * 24, -off * 8)
    cooler.current.rotation.z = -off * 0.5
    cooler.current.visible = off < 0.99

    const open = stage(p, 0.47, 0.54)
    plate.current.rotation.x = -open * 1.75
    lever.current.rotation.x = -open * 1.5
    // The processor comes out of its socket (the board drops away from it).
    board.current.position.y = -stage(p, 0.53, 0.6) * 2.2 - stage(p, 0.6, 0.66) * 9
    board.current.visible = p < 0.7
  })

  return (
    <>
      <group ref={desk}><Desk /></group>
      <group ref={rig}>
        <group ref={shell}>
          <Case />
          <PowerSupply />
        </group>
        <group ref={glass}><GlassPanel /></group>
        <group ref={board}>
          <Motherboard />
          <Socket plate={plate} lever={lever} />
          <group ref={card}><GraphicsCard /></group>
          <group ref={cooler}><Cooler /></group>
        </group>
      </group>
    </>
  )
}

function Scene({ progress, still }) {
  const everything = useRef()
  const root = useRef()
  const lid = useRef()
  const paste = useRef()
  const roof = useRef()
  const roofMaterial = useRef()
  const shown = useRef(0)
  const { camera, size } = useThree()
  const look = useMemo(() => new Vector3(), [])
  const eye = useMemo(() => new Vector3(), [])

  useLayoutEffect(() => castShadows(everything.current), [])

  const readers = useMemo(
    () =>
      SLOTS.map((_, i) => () => {
        const p = shown.current
        const focus = i === FOCUS
        return {
          mode: p > 0.72 && (focus || p < 0.84) ? 'running' : 'idle',
          color: ['#ff8f91', '#a9ddf2', '#b8a5e8', '#7ed9a0'][i % 4],
          rise: 0.25 + 0.75 * (focus ? stage(p, 0.8, 0.9) : stage(p, 0.72, 0.8) * 0.4),
          labels: focus && p > 0.88,
          speed: focus ? 0.7 : 1,
        }
      }),
    [],
  )

  useFrame((_, delta) => {
    shown.current = still ? progress.get() : MathUtils.damp(shown.current, progress.get(), 6, delta)
    const p = shown.current

    const lift = stage(p, 0.6, 0.68)
    const gone = stage(p, 0.68, 0.75)
    lid.current.position.set(-gone * 12, 0.62 + lift * 2.6 + gone * 2, -gone * 5)
    lid.current.rotation.set(-lift * 0.35, 0, gone * 0.7)
    lid.current.visible = gone < 0.98
    paste.current.position.y = 0.37 + lift * 1.3
    paste.current.material.opacity = 1 - stage(p, 0.63, 0.69)
    paste.current.visible = p > 0.4 && paste.current.material.opacity > 0.02

    // The top metal layer of the die clears to show the floorplan.
    const reveal = stage(p, 0.69, 0.76)
    roof.current.position.y = DIE_TOP + 0.05 + reveal * 0.8
    roofMaterial.current.opacity = 1 - reveal
    roof.current.visible = reveal < 0.98

    // The processor sits upright in the PC, then lies flat with the board.
    root.current.rotation.x = (Math.PI / 2) * (1 - stage(p, 0.23, 0.35))

    // Keep the picture clear of the text: beside it on wide screens, above it on narrow ones.
    const wide = size.width > 900
    camera.setViewOffset(size.width, size.height, wide ? -size.width * 0.17 : 0, wide ? 0 : size.height * 0.24, size.width, size.height)
    const narrow = Math.max(1, 1.2 / (size.width / size.height))
    frameShot(p, eye, look)
    // On a narrow screen frame the PC itself and step back far enough to fit it.
    if (!wide) look.x = MathUtils.lerp(2, look.x, stage(p, 0.08, 0.23))
    camera.position.copy(eye).sub(look).multiplyScalar(narrow).add(look)
    camera.lookAt(look)
  })

  return (
    <group ref={everything}>
      <Computer shown={shown} />
      <group ref={root}>
      <Substrate />
      {/* Silicon die */}
      <mesh geometry={box} position={[0, 0.13, 0]} scale={[5.8, 0.3, 4]}>
        <meshPhysicalMaterial map={siliconTexture('#232941')} metalness={0.8} roughness={0.25} iridescence={0.9} iridescenceIOR={1.6} />
      </mesh>
      {SLOTS.map(([x, z], i) => (
        <group key={i} position={[x, DIE_TOP, z]} scale={CORE_SCALE}>
          <Slab position={[0, -0.02, 0]} scale={[1.84, 0.04, 1.84]}><meshStandardMaterial color="#151a2c" metalness={0.6} roughness={0.4} /></Slab>
          <CoreDie read={readers[i]} />
        </group>
      ))}
      {/* Shared cache between the two rows */}
      <Slab position={[0, DIE_TOP, 0]} scale={[5.3, 0.07, 0.62]}>
        <meshStandardMaterial map={siliconTexture('#5b4a78')} metalness={0.7} roughness={0.3} />
      </Slab>
      <mesh ref={roof} geometry={box} scale={[5.8, 0.06, 4]}>
        <meshPhysicalMaterial ref={roofMaterial} transparent map={siliconTexture('#4b5376')} metalness={0.9} roughness={0.18} iridescence={1} />
      </mesh>
      <mesh ref={paste} geometry={box} scale={[5.4, 0.05, 3.6]}>
        <meshStandardMaterial transparent color="#9a9da3" roughness={0.95} />
      </mesh>
      {/* Heat spreader: a flange with a raised centre */}
      <group ref={lid}>
        <Slab position={[0, -0.12, 0]} scale={[6.9, 0.16, 6.9]}><meshStandardMaterial color="#a9adb5" metalness={1} roughness={0.34} /></Slab>
        <Slab position={[0, 0.1, 0]} scale={[5.9, 0.3, 5.9]}><meshStandardMaterial color="#c4c7cd" metalness={1} roughness={0.32} /></Slab>
        <mesh position={[0, 0.252, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.9, 5.9]} />
          <meshStandardMaterial map={lidTexture()} metalness={0.75} roughness={0.38} />
        </mesh>
      </group>
      </group>
    </group>
  )
}

export default function ChipStoryScene({ progress, still, visible }) {
  const light = window.matchMedia('(max-width: 768px)').matches
  return (
    <Canvas shadows={!light} frameloop={visible ? 'always' : 'never'} camera={{ fov: 36, position: [52, 18, 158], near: 0.5, far: 800 }} dpr={[1, 1.6]}>
      <color attach="background" args={['#07080b']} />
      <Studio intensity={0.6} shadows={light ? 0 : 55} sun={[25, 55, 70]} />
      <Scene progress={progress} still={still} />
      {!light && (
        <Suspense fallback={null}>
          <Effects intensity={0.5} threshold={0.75} />
        </Suspense>
      )}
    </Canvas>
  )
}
