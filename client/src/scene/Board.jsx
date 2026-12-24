// Static parts: motherboard, zones and circuit pathways.
import { useLayoutEffect, useRef } from 'react'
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
  ['new', 'New', '#747684', 0.08],
  ['ready', 'Ready Queue', '#f2c078', 0.14],
  ['completed', 'Completed', '#7ed9a0', 0.14],
]

export default function Board({ layout }) {
  const { bounds, zones, coreHalf, cores } = layout
  const trace = (key, x1, x2, z) => (
    <mesh key={key} geometry={box} position={[(x1 + x2) / 2, -0.04, z]} scale={[Math.abs(x2 - x1), 0.02, 0.05]}>
      <meshBasicMaterial color="#a9ddf2" transparent opacity={0.55} />
    </mesh>
  )
  const rows = [...new Set(cores.map((c) => c[2]))]

  return (
    <group>
      <mesh geometry={box} position={[bounds.centerX, -0.2, 0]} scale={[bounds.width, 0.3, bounds.depth]}>
        <meshStandardMaterial color="#161923" metalness={0.6} roughness={0.55} />
      </mesh>
      {ZONES.map(([id, title, color, opacity]) => {
        const { center, size } = zones[id]
        return (
          <group key={id}>
            <mesh geometry={box} position={[center[0], -0.03, center[1]]} scale={[size[0], 0.04, size[1]]}>
              <meshBasicMaterial color={color} transparent opacity={opacity} />
            </mesh>
            <Caption text={title} color={color} position={[center[0], 0.3, -size[1] / 2 - 0.8]} />
          </group>
        )
      })}
      {rows.flatMap((z) => [
        trace(`in${z}`, zones.ready.center[0] + zones.ready.size[0] / 2, -coreHalf + 0.2, z),
        trace(`out${z}`, coreHalf - 0.2, zones.completed.center[0] - zones.completed.size[0] / 2, z),
      ])}
      {trace('arrive', zones.new.center[0] + zones.new.size[0] / 2, zones.ready.center[0] - zones.ready.size[0] / 2, 0)}
    </group>
  )
}
