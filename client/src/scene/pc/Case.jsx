// The larger parts that come off the motherboard, the case around it and the desk.
import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { screenTexture } from '../chip/textures.js'
import { plane } from '../shared.js'
import { Fan, Glow, Instances, Metal, Plastic, Print, Slab } from './parts.jsx'

// Tube through a list of points: used for heat pipes and cables.
function Tube({ points, radius, children }) {
  const geometry = useMemo(
    () => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 40, radius, 10),
    [points, radius],
  )
  return <mesh geometry={geometry}>{children}</mesh>
}

const PIPES = [-2.4, -0.8, 0.8, 2.4].map((x) => [[x, 8.6, -2], [x, 1.6, -1.8], [x * 0.7, 0.75, 0], [x, 1.6, 1.8], [x, 8.6, 2]])

// Tower cooler: copper base, heat pipes, a stack of fins and a fan.
export function Cooler() {
  const fins = useMemo(() => Array.from({ length: 30 }, (_, i) => [0, 2.4 + i * 0.22, 0, 7.4, 0.07, 5.4]), [])
  return (
    <group>
      <Slab position={[0, 0.66, 0]} scale={[5.4, 0.45, 5.4]}><Metal color="#c98a5a" roughness={0.25} /></Slab>
      {PIPES.map((points, i) => <Tube key={i} points={points} radius={0.28}><Metal color="#c98a5a" roughness={0.25} /></Tube>)}
      <Instances items={fins}><Metal color="#c4cad4" roughness={0.38} /></Instances>
      {/* The fan on top blows air down through the fins */}
      <Fan radius={3} color="#b8a5e8" position={[0, 9.6, 0]} rotation={[-Math.PI / 2, 0, 0]} />
    </group>
  )
}

// Mounted flat so its three fans face the glass.
export function GraphicsCard() {
  return (
    <group position={[-2.5, 0, 13]}>
      <Slab position={[0, 2.1, 0]} scale={[21, 0.3, 8.6]}><Plastic color="#10241d" /></Slab>
      <RoundedBox args={[21, 2.6, 8.4]} radius={0.5} position={[0, 3.6, 0]}><Metal color="#2b303b" /></RoundedBox>
      <Slab position={[0, 3.9, 4.25]} scale={[18, 0.35, 0.16]}><Glow color="#a9ddf2" /></Slab>
      <Print text="COREVERSE GX 9000" position={[0, 4.93, 3.6]} width={7} />
      {[-6.6, 0, 6.6].map((x) => <Fan key={x} radius={2.6} color="#a9ddf2" position={[x, 5.1, -0.5]} rotation={[-Math.PI / 2, 0, 0]} />)}
      <Slab position={[-11, 3, 0]} scale={[0.4, 4.6, 9]}><Metal /></Slab>
    </group>
  )
}

const CABLES = [
  ...[-2.4, -1.2, 0, 1.2, 2.4].map((z) => [[14.6, 1, z], [17.5, 3, z + 1], [19, 2, 14 + z], [15, 0.5, 24 + z * 0.3]]),
  ...[-0.6, 0.4].map((dx) => [[4 + dx, 4.8, 13], [7 + dx, 8, 15], [10 + dx, 5, 21], [8 + dx, 0.5, 24]]),
]

export function PowerSupply() {
  return (
    <group>
      <RoundedBox args={[16, 10, 7]} radius={0.3} position={[-8, 4, 26]}><Plastic color="#15181f" /></RoundedBox>
      <Print text="COREVERSE 850W GOLD" position={[-8, 9.05, 26]} width={12} />
      <Slab position={[10, 4, 22.8]} scale={[20, 11, 0.4]}><Metal color="#22262f" roughness={0.5} /></Slab>
      {CABLES.map((points, i) => (
        <Tube key={i} points={points} radius={0.3}><Plastic color={i % 2 ? '#c8c4bb' : '#14161c'} /></Tube>
      ))}
    </group>
  )
}

// Tower case: x -17..23, z -15..31 (negative z is the top), open towards +y.
export function Case() {
  // Vent holes in the rear panel.
  const holes = useMemo(() => Array.from({ length: 60 }, (_, i) => [-17.4, 1 + (i % 5) * 2, 6 + Math.floor(i / 5) * 1.6, 0.15, 1.2, 0.6]), [])
  return (
    <group>
      <Slab position={[3, -1.8, 8]} scale={[40, 0.6, 46]}><Metal color="#1b1e26" roughness={0.55} /></Slab>
      {[[3, -15, 40, 0.7], [3, 31, 40, 0.7]].map(([x, z, w, d]) => (
        <Slab key={z} position={[x, 5.5, z]} scale={[w, 15, d]}><Metal color="#262a34" roughness={0.45} /></Slab>
      ))}
      <Slab position={[-17, 5.5, 8]} scale={[0.7, 15, 46]}><Metal color="#262a34" roughness={0.45} /></Slab>
      <Instances items={holes}><Plastic color="#05060a" /></Instances>
      {/* Front intake fans behind a slim front panel */}
      {[-7, 5, 17].map((z) => <Fan key={z} radius={4.4} color="#ff8f91" position={[21.6, 6, z]} rotation={[0, -Math.PI / 2, 0]} />)}
      {[-1, 12].map((y) => (
        <Slab key={y} position={[23.4, y, 8]} scale={[0.6, 1.4, 46]}><Metal color="#2f3440" /></Slab>
      ))}
      <Fan radius={3.6} color="#b8a5e8" position={[-15.6, 6, -8]} rotation={[0, Math.PI / 2, 0]} />
      {/* Feet */}
      {[-12, 18].map((x) => <Slab key={x} position={[x, 5.5, 32]} scale={[5, 13, 1.6]}><Plastic color="#0a0b0f" /></Slab>)}
    </group>
  )
}

export function GlassPanel() {
  return (
    <group position={[3, 13.4, 8]}>
      <mesh>
        <boxGeometry args={[39, 0.3, 45]} />
        <meshPhysicalMaterial color="#9fb4d8" transparent opacity={0.13} roughness={0.03} metalness={0.1} clearcoat={1} depthWrite={false} />
      </mesh>
      {[[0, -22.8, 40.4, 1], [0, 22.8, 40.4, 1], [-19.8, 0, 1, 45], [19.8, 0, 1, 45]].map(([x, z, w, d]) => (
        <Slab key={`${x}${z}`} position={[x, 0, z]} scale={[w, 0.7, d]}><Metal color="#2f3440" /></Slab>
      ))}
      {[[-18, -21], [18, -21], [-18, 21], [18, 21]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.4, z]}>
          <cylinderGeometry args={[0.6, 0.6, 0.5, 20]} />
          <Metal />
        </mesh>
      ))}
    </group>
  )
}

// Desk, monitor, keyboard and mouse, in the upright room (y is up).
export function Desk() {
  const keys = useMemo(() => {
    const list = []
    for (let row = 0; row < 5; row++) for (let col = 0; col < 15; col++) list.push([-9.8 + col * 1.4, 1.1, -2.8 + row * 1.4, 1.15, 0.5, 1.15])
    return list
  }, [])
  return (
    <group position={[0, -33, 0]}>
      <Slab position={[20, -1, 8]} scale={[130, 2, 46]}><meshStandardMaterial color="#241c19" roughness={0.45} metalness={0.15} /></Slab>
      <group position={[44, 0, 0]}>
        <Slab position={[0, 0.4, 0]} scale={[14, 0.8, 9]}><Metal color="#2a2f3a" /></Slab>
        <Slab position={[0, 8, -1]} scale={[3, 16, 1]}><Metal color="#2a2f3a" /></Slab>
        <RoundedBox args={[34, 20.4, 1.2]} radius={0.3} position={[0, 21, 0]}><Plastic color="#0b0d11" /></RoundedBox>
        <mesh geometry={plane} position={[0, 21, 0.65]} scale={[32.6, 18.4, 1]}>
          <meshBasicMaterial map={screenTexture()} />
        </mesh>
      </group>
      <group position={[38, 0, 18]}>
        <RoundedBox args={[22, 1, 8]} radius={0.3} position={[0, 0.5, 0]}><Metal color="#2a2f3a" /></RoundedBox>
        <Instances items={keys}><Plastic color="#e8e6e2" roughness={0.45} /></Instances>
        <Slab position={[0, 0.3, 4.1]} scale={[21, 0.3, 0.15]}><Glow color="#b8a5e8" /></Slab>
      </group>
      <RoundedBox args={[3.4, 1.8, 5.6]} radius={0.85} position={[55, 0.9, 18]}><Plastic color="#1b1f29" /></RoundedBox>
    </group>
  )
}
