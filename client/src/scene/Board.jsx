// Static parts: circuit board, the open processor die, queue sockets and data buses.
import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CORE_SPACING } from './layout.js'
import { motherboardTexture, siliconTexture, unitTexture } from './chip/textures.js'
import MotherboardDetails, { MARGIN } from './MotherboardDetails.jsx'
import { Print } from './pc/parts.jsx'
import { box, setLabel } from './shared.js'

function Caption({ text, position, color }) {
  const sprite = useRef()
  useLayoutEffect(() => setLabel(sprite.current, text, color, 0.5), [text, color])
  return (
    <sprite ref={sprite} position={position}>
      <spriteMaterial transparent depthTest={false} />
    </sprite>
  )
}

const ZONES = [
  ['new', 'New', '#9a9cab'],
  ['ready', 'Ready Queue', '#f2c078'],
  ['completed', 'Completed', '#7ed9a0'],
]

const Slab = ({ position, scale, children }) => (
  <mesh geometry={box} position={position} scale={scale}>{children}</mesh>
)

const Gold = () => <meshStandardMaterial color="#d8ae55" metalness={1} roughness={0.3} />

// A copper bus with signals running along it.
function Bus({ from, to, z }) {
  const pulses = useRef()
  useFrame(({ clock }) => {
    pulses.current.children.forEach((pulse, i) => {
      pulse.position.x = from + ((clock.elapsedTime * 0.35 + i / 3) % 1) * (to - from)
    })
  })
  return (
    <group>
      {[-0.12, 0, 0.12].map((offset) => (
        <Slab key={offset} position={[(from + to) / 2, -0.035, z + offset]} scale={[to - from, 0.02, 0.035]}><Gold /></Slab>
      ))}
      <group ref={pulses}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={box} position={[from, -0.01, z + (i - 1) * 0.12]} scale={[0.18, 0.02, 0.04]}>
            <meshBasicMaterial color="#a9ddf2" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export default function Board({ layout }) {
  const { bounds, zones, coreHalf, cores } = layout
  const rows = [...new Set(cores.map((c) => c[2]))]
  const dieWidth = coreHalf * 2 + 0.3
  const coreDepth = rows.length * CORE_SPACING
  // Room on the die for a strip of shared cache above and below the cores.
  const dieDepth = coreDepth + 1.5
  const contacts = (length) => Array.from({ length: Math.floor(length / 0.32) }, (_, i) => -length / 2 + 0.2 + i * 0.32)

  return (
    <group>
      <Slab position={[bounds.centerX, -0.22, 0]} scale={[bounds.width, 0.3, bounds.depth + MARGIN * 2]}>
        <meshStandardMaterial map={motherboardTexture()} metalness={0.35} roughness={0.55} />
      </Slab>
      {/* The die the cores are built on */}
      <Slab position={[0, -0.04, 0]} scale={[dieWidth, 0.07, dieDepth]}>
        <meshPhysicalMaterial map={siliconTexture('#232941')} metalness={0.8} roughness={0.28} iridescence={0.8} />
      </Slab>
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0, side * (coreDepth / 2 + 0.38)]}>
          <Slab position={[0, 0.01, 0]} scale={[dieWidth - 0.3, 0.06, 0.55]}>
            <meshStandardMaterial map={unitTexture('memory')} color="#b9a5e8" metalness={0.7} roughness={0.35} />
          </Slab>
          <Print text="Shared L3 cache" position={[0, 0.05, 0]} width={1.5} />
        </group>
      ))}
      {/* Metal socket bracket around the die, with its lever */}
      {[[0, -1, dieWidth + 1.1, 0.16], [0, 1, dieWidth + 1.1, 0.16], [-1, 0, 0.16, dieDepth + 1.1], [1, 0, 0.16, dieDepth + 1.1]].map(([sx, sz, w, d]) => (
        <Slab key={`${sx}${sz}`} position={[sx * (dieWidth / 2 + 0.48), -0.02, sz * (dieDepth / 2 + 0.48)]} scale={[w, 0.14, d]}>
          <meshStandardMaterial color="#aeb4c0" metalness={1} roughness={0.32} />
        </Slab>
      ))}
      <Slab position={[dieWidth / 2 + 0.66, 0.06, 0]} scale={[0.08, 0.08, dieDepth + 0.6]}>
        <meshStandardMaterial color="#d5d9e2" metalness={1} roughness={0.25} />
      </Slab>
      <MotherboardDetails layout={layout} />
      {/* Data buses between rows of cores */}
      {rows.slice(1).map((z) => <Bus key={z} from={-coreHalf} to={coreHalf} z={z - CORE_SPACING / 2} />)}
      {contacts(dieWidth).flatMap((x) => [-1, 1].map((side) => (
        <Slab key={`x${x}${side}`} position={[x, -0.05, side * (dieDepth / 2 + 0.16)]} scale={[0.14, 0.04, 0.24]}><Gold /></Slab>
      )))}
      {contacts(dieDepth).flatMap((z) => [-1, 1].map((side) => (
        <Slab key={`z${z}${side}`} position={[side * (dieWidth / 2 + 0.16), -0.05, z]} scale={[0.24, 0.04, 0.14]}><Gold /></Slab>
      )))}
      {ZONES.map(([id, title, color]) => {
        const { center, size } = zones[id]
        return (
          <group key={id}>
            <Slab position={[center[0], -0.05, center[1]]} scale={[size[0], 0.04, size[1]]}>
              <meshStandardMaterial color="#12151d" metalness={0.7} roughness={0.45} />
            </Slab>
            {[-1, 1].map((side) => (
              <Slab key={side} position={[center[0], -0.01, center[1] + side * (size[1] / 2)]} scale={[size[0], 0.08, 0.08]}>
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} metalness={0.6} roughness={0.4} />
              </Slab>
            ))}
            <Caption text={title} color={color} position={[center[0], 0.3, -size[1] / 2 - 0.55]} />
          </group>
        )
      })}
      {rows.map((z) => (
        <group key={z}>
          <Bus from={zones.ready.center[0] + zones.ready.size[0] / 2} to={-coreHalf - 0.15} z={z} />
          <Bus from={coreHalf + 0.15} to={zones.completed.center[0] - zones.completed.size[0] / 2} z={z} />
        </group>
      ))}
      <Bus from={zones.new.center[0] + zones.new.size[0] / 2} to={zones.ready.center[0] - zones.ready.size[0] / 2} z={0} />
    </group>
  )
}
