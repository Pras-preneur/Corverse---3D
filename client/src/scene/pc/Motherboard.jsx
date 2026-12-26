// The desktop motherboard. The CPU socket is at the origin and -z is the top of the board.
import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import { motherboardTexture } from '../chip/textures.js'
import { Capacitors, cylinder, Glow, Heatsink, Instances, Metal, Plastic, Print, RamStick, Slab } from './parts.jsx'

export const SURFACE = -0.75 // top face of the board

export default function Motherboard() {
  const parts = useMemo(() => {
    let seed = 11
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const smd = []
    while (smd.length < 420) {
      const x = -13 + random() * 28
      const z = -12 + random() * 33
      if (Math.abs(x) < 6.5 && Math.abs(z) < 6.5) continue
      smd.push([x, 0.08, z, random() > 0.5 ? 0.34 : 0.18, 0.14, random() > 0.5 ? 0.34 : 0.18])
    }
    const capacitors = []
    for (let i = 0; i < 9; i++) capacitors.push([-5.2 + i * 1.3, -6.4], [-6.4, -4.4 + i * 1.2])
    const chokes = []
    for (let i = 0; i < 7; i++) chokes.push([-4.6 + i * 1.5, 0.45, -7.8, 1.1, 0.9, 1.1], [-7.8, 0.45, -4 + i * 1.5, 1.1, 0.9, 1.1])
    const screws = [-12.8, 1, 14.8].flatMap((x) => [-11.8, 6.5, 20.8].map((z) => [x, 0.12, z, 0.7, 0.24, 0.7]))
    return { smd, capacitors, chokes, screws }
  }, [])

  return (
    <group position={[0, SURFACE, 0]}>
      <Slab position={[1, -0.25, 4.5]} scale={[30, 0.5, 35]}>
        <meshStandardMaterial map={motherboardTexture()} metalness={0.35} roughness={0.55} />
      </Slab>
      <Instances items={parts.smd}><meshStandardMaterial color="#59606e" metalness={0.8} roughness={0.35} /></Instances>
      <Instances items={parts.screws} geometry={cylinder}><Metal /></Instances>
      <Instances items={parts.chokes}><Metal color="#565d6b" roughness={0.5} /></Instances>
      <Capacitors spots={parts.capacitors} radius={0.42} height={1.1} />
      {/* Power delivery heatsinks above and beside the socket */}
      <Heatsink position={[-0.2, 0, -10.2]} size={[11, 2.6, 2.4]} fins={14} />
      <group rotation={[0, Math.PI / 2, 0]}><Heatsink position={[0.6, 0, -10.2]} size={[11, 2.6, 2.4]} fins={14} /></group>
      {/* Rear ports */}
      {[-8.6, -5.2, -1.8, 1.4].map((z, i) => (
        <group key={z} position={[-13, 1.5, z]}>
          <Slab scale={[2.2, 3, 2.8]}><Metal color="#9aa1ae" /></Slab>
          <Slab position={[-1.12, 0.2, 0]} scale={[0.1, 1.1, 2]}><Plastic color={i % 2 ? '#2456a8' : '#0b0d11'} /></Slab>
        </group>
      ))}
      <RoundedBox args={[2.6, 1, 9]} radius={0.3} position={[-10.6, 3.2, -4]}><Plastic color="#1b1f29" /></RoundedBox>
      {/* Memory */}
      {[7.6, 8.9, 10.2, 11.5].map((x, i) => (
        <group key={x} position={[x, 0, -1]} rotation={[0, Math.PI / 2, 0]}>
          <RamStick position={[0, 0, 0]} light={['#ff8f91', '#b8a5e8', '#a9ddf2', '#7ed9a0'][i]} />
        </group>
      ))}
      {/* 24-pin power and storage connectors */}
      <Slab position={[14.2, 0.9, 0]} scale={[1.3, 1.8, 7]}><Plastic color="#e9e4d8" /></Slab>
      {[9, 11, 13].map((z) => <Slab key={z} position={[14.6, 0.6, z]} scale={[1.6, 1.2, 1.5]}><Plastic color="#0b0d11" /></Slab>)}
      {/* M.2 drive cover, expansion slots and chipset */}
      <RoundedBox args={[11, 0.55, 2.2]} radius={0.18} position={[-1, 0.3, 8.2]}><Metal color="#333945" /></RoundedBox>
      <Print text="M.2  NVMe SSD" position={[-1, 0.59, 8.2]} width={6} />
      {[11.2, 15.6, 18.6].map((z) => (
        <group key={z} position={[-3, 0.35, z]}>
          <Slab scale={[17, 0.7, 0.9]}><Metal color="#8c93a1" /></Slab>
          <Slab position={[0, 0.37, 0]} scale={[16, 0.06, 0.25]}><Plastic color="#05060a" /></Slab>
        </group>
      ))}
      <RoundedBox args={[6, 1.1, 6]} radius={0.3} position={[9.4, 0.55, 14]}><Metal color="#2c313c" /></RoundedBox>
      <Slab position={[9.4, 1.12, 16]} scale={[4.6, 0.08, 0.25]}><Glow color="#ff8f91" /></Slab>
      <Print text="COREVERSE Z9" position={[9.4, 1.13, 14]} width={5} />
      <Print text="CPU SOCKET" position={[0, 0.03, 6.1]} width={3.6} color="#8b93a7" />
    </group>
  )
}

// The frame that holds the CPU, with a hinged metal load plate and its lever.
export function Socket({ plate, lever }) {
  return (
    <group position={[0, SURFACE, 0]}>
      <Slab position={[0, 0.1, 0]} scale={[9.4, 0.2, 9.4]}><Plastic color="#d7d2c2" roughness={0.6} /></Slab>
      {[[0, -4.45, 9.4, 0.5], [0, 4.45, 9.4, 0.5], [-4.45, 0, 0.5, 8.4], [4.45, 0, 0.5, 8.4]].map(([x, z, w, d]) => (
        <Slab key={`${x}${z}`} position={[x, 0.32, z]} scale={[w, 0.3, d]}><Plastic color="#2b2f38" /></Slab>
      ))}
      <group ref={plate} position={[0, 0.75, -5]}>
        {[[0, 0.3, 9.6, 0.6], [0, 9.7, 9.6, 0.6], [-4.55, 5, 0.5, 9.4], [4.55, 5, 0.5, 9.4]].map(([x, z, w, d]) => (
          <Slab key={`${x}${z}`} position={[x, 0, z]} scale={[w, 0.18, d]}><Metal /></Slab>
        ))}
      </group>
      <group ref={lever} position={[5.3, 0.4, -4.8]}>
        <Slab position={[0, 0, 4.9]} scale={[0.22, 0.22, 9.8]}><Metal /></Slab>
        <Slab position={[-0.45, 0, 9.8]} scale={[1.1, 0.22, 0.22]}><Metal /></Slab>
      </group>
    </group>
  )
}
