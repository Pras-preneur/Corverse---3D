// Animated CPU behind every page. Decoration only: it shows no simulation data.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion } from 'framer-motion'
import { AdditiveBlending, BoxGeometry, CanvasTexture, EdgesGeometry, Vector3 } from 'three'

const box = new BoxGeometry(1, 1, 1)
const edges = new EdgesGeometry(box)

const INK = '#f4f0ed'
const CORAL = '#ff8f91'
const CRYSTAL = '#a9ddf2'
const LAVENDER = '#b8a5e8'
const ROSE = '#e8b6ca'
const COLORS = [CRYSTAL, CORAL, LAVENDER, ROSE]

const halo = (() => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.35)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
})()

const Halo = ({ color, scale, opacity, position, material }) => (
  <sprite position={position} scale={scale}>
    <spriteMaterial ref={material} map={halo} color={color} opacity={opacity} transparent depthWrite={false} blending={AdditiveBlending} />
  </sprite>
)

// Each page looks at the processor from a slightly different place.
const VIEWS = {
  '': [0, 6, 17], learn: [-6, 5, 15], algorithms: [6, 6, 15], simulator: [0, 11, 19], processes: [-4, 9, 16],
  compare: [5, 9, 17], analytics: [-5, 7, 17], history: [3, 4, 16], about: [0, 4, 13],
}

function Block({ position, scale, color, emissive = '#000000', glow = 0, outline, material }) {
  return (
    <group position={position} scale={scale}>
      <mesh geometry={box}>
        <meshStandardMaterial ref={material} color={color} emissive={emissive} emissiveIntensity={glow} metalness={0.75} roughness={0.3} />
      </mesh>
      {outline && (
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={outline} transparent opacity={1} />
        </lineSegments>
      )}
    </group>
  )
}

function Cpu({ position, size = 1, spin = 0.08, moving }) {
  const group = useRef()
  const cores = useRef([])
  const halos = useRef([])
  useFrame(({ clock }, delta) => {
    if (!moving) return
    const t = clock.elapsedTime
    group.current.rotation.y += delta * spin
    group.current.position.y = position[1] + Math.sin(t * 0.55) * 0.25
    // One core after another lights up, like a scheduler going round.
    cores.current.forEach((material, i) => {
      const lit = Math.max(0, Math.sin(t * 1.8 - i * (Math.PI / 4))) ** 4
      material.emissiveIntensity = 0.5 + 2 * lit
      if (halos.current[i]) halos.current[i].opacity = 0.12 + 0.75 * lit
    })
  })
  return (
    <group ref={group} position={position} scale={size} rotation={[0.25, 0.5, 0]}>
      <Block scale={[5.4, 0.3, 5.4]} color="#181c26" outline={CORAL} />
      <Block position={[0, 0.3, 0]} scale={[4.4, 0.3, 4.4]} color="#2a2f3d" />
      {Array.from({ length: 8 }, (_, i) => (
        <Block key={i} material={(m) => { cores.current[i] = m }}
          position={[((i % 4) - 1.5) * 0.98, 0.65, i < 4 ? -0.95 : 0.95]} scale={[0.82, 0.4, 1.6]}
          color="#2a2f3d" emissive={COLORS[i % 4]} glow={1} outline={COLORS[i % 4]} />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Halo key={i} material={(m) => { halos.current[i] = m }} color={COLORS[i % 4]} scale={2.6} opacity={0.35}
          position={[((i % 4) - 1.5) * 0.98, 1.2, i < 4 ? -0.95 : 0.95]} />
      ))}
      <Halo color={CORAL} scale={12} opacity={0.22} position={[0, 0, 0]} />
      {Array.from({ length: 11 }, (_, i) => (i - 5) * 0.46).flatMap((o) =>
        [[o, 3.05, 0.1, 0.7], [o, -3.05, 0.1, 0.7], [3.05, o, 0.7, 0.1], [-3.05, o, 0.7, 0.1]].map(([x, z, w, d]) => (
          <Block key={`${x},${z}`} position={[x, -0.05, z]} scale={[w, 0.08, d]} color="#ffd2bd" emissive={CORAL} glow={0.8} />
        )),
      )}
    </group>
  )
}

// A circuit trace with a bright packet travelling along it.
function Trace({ points, color, speed, offset, moving }) {
  const packet = useRef()
  const path = useMemo(() => {
    const at = points.map(([x, z]) => new Vector3(x, -3.4, z))
    return at.slice(1).map((to, i) => ({ from: at[i], to, length: at[i].distanceTo(to) }))
  }, [points])
  const total = path.reduce((sum, s) => sum + s.length, 0)
  useFrame(({ clock }) => {
    let distance = ((moving ? clock.elapsedTime * speed : 0) + offset) % total
    const part = path.find((s) => (distance <= s.length ? true : ((distance -= s.length), false))) ?? path[0]
    packet.current.position.lerpVectors(part.from, part.to, Math.min(1, distance / part.length))
  })
  return (
    <group>
      {path.map((s, i) => (
        <mesh key={i} geometry={box} position={[(s.from.x + s.to.x) / 2, -3.4, (s.from.z + s.to.z) / 2]}
          scale={[Math.abs(s.to.x - s.from.x) + 0.07, 0.03, Math.abs(s.to.z - s.from.z) + 0.07]}>
          <meshBasicMaterial color={color} transparent opacity={0.75} />
        </mesh>
      ))}
      <group ref={packet}>
        <mesh geometry={box} scale={0.34}>
          <meshBasicMaterial color={color} />
        </mesh>
        <Halo color={color} scale={2} opacity={0.9} />
      </group>
    </group>
  )
}

// Every segment runs along one axis, like a real board.
const TRACES = [
  { points: [[-22, -6], [-10, -6], [-10, -2], [-3, -2]], color: CRYSTAL, speed: 4 },
  { points: [[22, -8], [12, -8], [12, -3], [3, -3]], color: CORAL, speed: 5 },
  { points: [[-20, 5], [-9, 5], [-9, 1], [-3, 1]], color: LAVENDER, speed: 3.5 },
  { points: [[20, 4], [8, 4], [8, 1], [3, 1]], color: CRYSTAL, speed: 4.5 },
  { points: [[-6, -20], [-6, -10], [-1, -10], [-1, -3]], color: ROSE, speed: 3 },
  { points: [[7, -20], [7, -12], [1, -12], [1, -3]], color: CORAL, speed: 4 },
  { points: [[-14, 9], [-4, 9], [-4, 5], [-1, 5]], color: CRYSTAL, speed: 3 },
  { points: [[15, 9], [5, 9], [5, 6], [2, 6]], color: LAVENDER, speed: 3.8 },
]

function Dust({ count, moving }) {
  const points = useRef()
  const positions = useMemo(() => {
    const spread = [44, 24, 30]
    return Float32Array.from({ length: count * 3 }, (_, i) => (Math.random() - 0.5) * spread[i % 3])
  }, [count])
  useFrame(({ clock }) => {
    if (moving) points.current.rotation.y = clock.elapsedTime * 0.015
  })
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={ROSE} size={0.13} transparent opacity={0.9} blending={AdditiveBlending} depthWrite={false} />
    </points>
  )
}

// Glides between the page views and leans with the mouse.
function Camera({ route, moving }) {
  const camera = useThree((s) => s.camera)
  const mouse = useRef([0, 0])
  const target = useMemo(() => new Vector3(), [])
  useEffect(() => {
    const move = (e) => {
      mouse.current = [e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5]
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  useFrame((_, delta) => {
    const [x, y, z] = VIEWS[route] ?? VIEWS['']
    target.set(x + (moving ? mouse.current[0] * 2.5 : 0), y - (moving ? mouse.current[1] * 1.5 : 0), z)
    if (moving) camera.position.lerp(target, Math.min(1, delta * 2))
    else camera.position.copy(target)
    camera.lookAt(0, -1, 0)
  })
  return null
}

export default function CpuWorld({ route }) {
  const moving = !useReducedMotion()
  const [small] = useState(() => window.matchMedia('(max-width: 768px)').matches)
  return (
    <Canvas camera={{ position: VIEWS[''], fov: 45 }} dpr={small ? 1 : [1, 1.5]} frameloop={moving ? 'always' : 'demand'} gl={{ antialias: !small, powerPreference: 'low-power' }}>
      <color attach="background" args={['#08090d']} />
      <fog attach="fog" args={['#08090d', 26, 60]} />
      <ambientLight color={INK} intensity={1.1} />
      <directionalLight position={[8, 14, 10]} intensity={2} />
      <pointLight position={[-12, 6, -4]} color={CRYSTAL} intensity={300} />
      <pointLight position={[12, 5, -4]} color={CORAL} intensity={280} />
      <Camera route={route.split('/')[1]} moving={moving} />
      <Cpu position={small ? [0, -2, -3] : [6.5, -0.5, -2]} size={small ? 1 : 1.2} moving={moving} />
      {!small && <Cpu position={[-10, 1, -9]} size={0.75} spin={-0.12} moving={moving} />}
      <Block position={[0, -3.75, -4]} scale={[46, 0.4, 34]} color="#0e1017" />
      {TRACES.map((t, i) => <Trace key={i} {...t} offset={i * 3.7} moving={moving} />)}
      <Dust count={small ? 150 : 500} moving={moving} />
    </Canvas>
  )
}
