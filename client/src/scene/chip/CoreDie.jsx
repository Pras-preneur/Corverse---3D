// One core seen from above, with its internal units and instructions moving through them.
// `read()` is called every frame and returns { mode, color, speed, rise, labels, time }.
// The unit activity illustrates how a core works; the engine itself counts time units.
import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Vector3 } from 'three'
import { box, setLabel } from '../shared.js'
import { unitTexture } from './textures.js'
import { alongPipeline, PIPELINES, UNITS } from './units.js'

const PACKETS = 20
const SAVING = new Set(['regs', 'l1d', 'lsu'])
const SWITCH_COLOR = new Color('#b8a5e8')
const scratch = new Vector3()

export default function CoreDie({ read }) {
  const units = useRef([])
  const materials = useRef([])
  const labels = useRef([])
  const packets = useRef()
  const clockTime = useRef(0)

  useLayoutEffect(() => {
    UNITS.forEach(([, name], i) => setLabel(labels.current[i], name, '#eef2ff', 0.09))
  }, [])

  useFrame((_, delta) => {
    const { mode, color, speed = 1, rise = 1, labels: showLabels } = read()
    if (mode === 'running') clockTime.current += delta * 0.55 * speed
    else if (mode === 'switching') clockTime.current += delta
    const t = clockTime.current

    UNITS.forEach(([id, , , , , , height], i) => {
      const unit = units.current[i]
      const h = Math.max(0.02, height * rise)
      unit.scale.y = h
      unit.position.y = h / 2
      const material = materials.current[i]
      if (mode === 'running') {
        material.emissive.set(color)
        material.emissiveIntensity = 0.2 + 0.75 * Math.max(0, Math.sin(t * 9 - i * 1.3)) ** 3
      } else if (mode === 'switching' && SAVING.has(id)) {
        material.emissive.copy(SWITCH_COLOR)
        material.emissiveIntensity = 0.3 + 0.6 * Math.abs(Math.sin(t * 8))
      } else {
        material.emissive.set('#27304d')
        material.emissiveIntensity = 0.12
      }
      labels.current[i].visible = Boolean(showLabels) && rise > 0.6
      labels.current[i].position.y = h + 0.09
    })

    packets.current.visible = mode === 'running' && rise > 0.5
    if (packets.current.visible) {
      packets.current.children.forEach((packet, i) => {
        alongPipeline(PIPELINES[i % PIPELINES.length], (t * 0.9 + i / PACKETS) % 1, scratch)
        packet.position.copy(scratch)
        packet.material.color.set(color)
      })
    }
  })

  return (
    <group>
      {UNITS.map(([id, , x, z, width, depth, height, kind], i) => (
        <group key={id} position={[x, 0, z]}>
          <mesh ref={(m) => (units.current[i] = m)} geometry={box} position={[0, height / 2, 0]} scale={[width, height, depth]}>
            <meshStandardMaterial ref={(m) => (materials.current[i] = m)} map={unitTexture(kind)} emissiveMap={unitTexture(kind)} metalness={0.7} roughness={0.34} />
          </mesh>
          <sprite ref={(s) => (labels.current[i] = s)} visible={false}>
            <spriteMaterial transparent depthTest={false} />
          </sprite>
        </group>
      ))}
      <group ref={packets} visible={false}>
        {Array.from({ length: PACKETS }, (_, i) => (
          <mesh key={i} geometry={box} scale={0.045}>
            <meshBasicMaterial toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
