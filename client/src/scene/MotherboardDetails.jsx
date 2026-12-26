// The hardware around the processor in the Simulator: memory, power delivery, chipset and slots.
// It sits in strips above and below the queues, so it never hides a process.
import { useMemo } from 'react'
import { RoundedBox } from '@react-three/drei'
import { Capacitors, cylinder, Glow, Heatsink, Instances, Metal, Plastic, Print, RamStick, Slab } from './pc/parts.jsx'

export const MARGIN = 4.2 // extra board above and below

export default function MotherboardDetails({ layout }) {
  const { bounds } = layout
  const { left, right, width, depth, centerX } = bounds
  const top = -depth / 2 - MARGIN / 2
  const bottom = depth / 2 + MARGIN / 2

  const parts = useMemo(() => {
    let seed = 5
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const smd = Array.from({ length: Math.round(width * 14) }, (_, i) => [
      left + 0.4 + random() * (width - 0.8),
      -0.02,
      (i % 2 ? 1 : -1) * (depth / 2 + 0.2 + random() * (MARGIN - 0.5)),
      random() > 0.5 ? 0.16 : 0.09,
      0.07,
      random() > 0.5 ? 0.16 : 0.09,
    ])
    const capacitors = Array.from({ length: 10 }, (_, i) => [-2.7 + i * 0.6, top + 1.2])
    const chokes = Array.from({ length: 8 }, (_, i) => [-2.45 + i * 0.7, 0.16, top + 0.45, 0.5, 0.42, 0.5])
    const screws = [left + 0.45, right - 0.45].flatMap((x) => [top - MARGIN / 2 + 0.45, bottom + MARGIN / 2 - 0.45].map((z) => [x, 0, z, 0.36, 0.12, 0.36]))
    return { smd, capacitors, chokes, screws }
  }, [left, right, width, depth, top, bottom])

  // Memory and ports live toward the ends of the board.
  const ramX = left + 4.4
  const portX = right - 3.2

  return (
    <group>
      <Instances items={parts.smd}><meshStandardMaterial color="#6a7282" metalness={0.8} roughness={0.35} /></Instances>
      <Instances items={parts.screws} geometry={cylinder}><Metal /></Instances>
      <Instances items={parts.chokes}><Metal color="#565d6b" roughness={0.5} /></Instances>
      <Capacitors spots={parts.capacitors} radius={0.2} height={0.5} y={-0.07} />
      <Heatsink position={[0, -0.07, top - 0.8]} size={[5.6, 1, 1.1]} fins={12} />
      {[-0.7, 0.1, 0.9].map((offset, i) => (
        <group key={offset} position={[ramX, -0.07, top + offset]}>
          <RamStick position={[0, 0, 0]} length={6} height={1.1} light={['#ff8f91', '#b8a5e8', '#a9ddf2'][i]} label="MAIN MEMORY" glow={0.45} />
        </group>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[portX + (i % 2) * 1.6 - 0.4, 0.45, top - 0.8 + Math.floor(i / 2) * 1.6]}>
          <Slab scale={[1.2, 0.95, 1.2]}><Metal color="#9aa1ae" /></Slab>
          <Slab position={[0, 0.5, 0]} scale={[0.75, 0.06, 0.5]}><Plastic color={i % 2 ? '#2456a8' : '#0b0d11'} /></Slab>
        </group>
      ))}
      <RoundedBox args={[2.6, 0.55, 2.4]} radius={0.14} position={[right - 3, 0.2, bottom + 0.3]}><Metal color="#2c313c" /></RoundedBox>
      <Print text="CHIPSET" position={[right - 3, 0.49, bottom + 0.3]} width={2} />
      <Slab position={[right - 3, 0.49, bottom + 1.2]} scale={[1.9, 0.05, 0.12]}><Glow color="#ff8f91" /></Slab>
      <RoundedBox args={[5, 0.3, 1]} radius={0.08} position={[centerX - 2, 0.08, bottom - 0.9]}><Metal color="#333945" /></RoundedBox>
      <Print text="M.2  NVMe SSD" position={[centerX - 2, 0.24, bottom - 0.9]} width={3.2} />
      {[0.4, 1.4].map((offset) => (
        <group key={offset} position={[centerX - 1, 0.1, bottom + offset]}>
          <Slab scale={[Math.min(10, width * 0.5), 0.34, 0.4]}><Metal color="#8c93a1" /></Slab>
          <Slab position={[0, 0.18, 0]} scale={[Math.min(9.4, width * 0.47), 0.04, 0.1]}><Plastic color="#05060a" /></Slab>
        </group>
      ))}
      <Slab position={[left + 1.4, 0.4, bottom]} scale={[0.9, 0.9, 3]}><Plastic color="#3a3f4b" /></Slab>
      <Print text="COREVERSE Z9 MOTHERBOARD" position={[left + 5.6, -0.06, bottom + 1.2]} width={6} color="#8b93a7" />
    </group>
  )
}
