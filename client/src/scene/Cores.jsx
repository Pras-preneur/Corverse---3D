import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, DoubleSide, RingGeometry, Vector3 } from 'three'
import { box, setLabel } from './shared.js'

const SEGMENTS = 64
const SPARKS = 10

function Core({ id, position, frame, colors, bursts, onHover, onSelect }) {
  const material = useRef()
  const ring = useRef()
  const pulse = useRef()
  const status = useRef()
  const name = useRef()
  const trail = useRef()
  const sparks = useRef()
  // Each core needs its own ring because progress is shown with the draw range.
  const ringGeometry = useMemo(() => new RingGeometry(0.62, 0.76, SEGMENTS, 1, Math.PI / 2), [])
  useLayoutEffect(() => () => ringGeometry.dispose(), [ringGeometry])
  useLayoutEffect(() => setLabel(name.current, `Core ${id}`, '#d5d1d3', 0.42), [id])
  const scratch = useMemo(() => new Vector3(), [])

  useFrame(({ clock }) => {
    const { snapshot, age, duration, fraction, events, origins, reduced } = frame.current
    if (!snapshot) return
    const core = snapshot.cores[id - 1]
    const process = core.pid ? snapshot.processes[core.pid] : null
    const effect = age < duration ? 1 - age / duration : 0
    const color = core.pid ? colors[core.pid] : '#a9ddf2'

    material.current.emissive.set(core.status === 'switching' ? '#b8a5e8' : color)
    material.current.emissiveIntensity =
      core.status === 'running' ? 0.55 : core.status === 'switching' ? 0.35 : reduced ? 0.05 : 0.08 + 0.06 * Math.sin(clock.elapsedTime * 1.6 + id)

    ring.current.visible = core.status === 'running'
    if (ring.current.visible) {
      const burst = bursts[core.pid]
      const progress = Math.min(1, (burst - process.remaining + fraction) / burst)
      ringGeometry.setDrawRange(0, Math.ceil(progress * SEGMENTS) * 6)
      ring.current.material.color.set(color)
    }

    setLabel(
      status.current,
      core.status === 'idle' ? 'idle' : core.status === 'switching' ? 'switching' : `${process.remaining} left`,
      core.status === 'idle' ? '#747684' : '#f4f0ed',
      0.46,
    )

    const switched = events.some((e) => e.type === 'switch' && e.core === id)
    pulse.current.visible = !reduced && switched && effect > 0
    if (pulse.current.visible) {
      pulse.current.scale.setScalar(0.8 + (1 - effect) * 1.2)
      pulse.current.material.opacity = effect
    }

    // Light trail from where the dispatched process started
    const dispatch = events.find((e) => e.type === 'dispatch' && e.core === id)
    const origin = dispatch && origins[dispatch.pid]
    trail.current.visible = !reduced && Boolean(origin) && effect > 0
    if (trail.current.visible) {
      scratch.set(position[0], 0.75, position[2])
      trail.current.position.copy(origin).add(scratch).multiplyScalar(0.5)
      trail.current.scale.set(0.07, 0.07, origin.distanceTo(scratch))
      trail.current.lookAt(scratch)
      trail.current.material.color.set(colors[dispatch.pid])
      trail.current.material.opacity = effect * 0.8
    }

    const completed = events.some((e) => e.type === 'complete' && e.core === id)
    sparks.current.visible = !reduced && completed && effect > 0
    if (sparks.current.visible) {
      const spread = (1 - effect) * 1.3
      sparks.current.children.forEach((spark, i) => {
        const angle = (i / SPARKS) * Math.PI * 2
        spark.position.set(Math.cos(angle) * spread, 0.9 + spread * (i % 2 ? 0.8 : 0.3), Math.sin(angle) * spread)
        spark.scale.setScalar(0.14 * effect)
      })
    }
  })

  const [x, , z] = position
  return (
    <group>
      <group position={[x, 0, z]}>
        <mesh
          geometry={box}
          position={[0, 0.25, 0]}
          scale={[1.75, 0.5, 1.75]}
          onPointerOver={(e) => {
            e.stopPropagation()
            onHover({ type: 'core', id })
          }}
          onPointerOut={() => onHover(null)}
          onClick={(e) => {
            e.stopPropagation()
            onSelect(id)
          }}
        >
          <meshStandardMaterial ref={material} color="#1c1f2b" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh ref={ring} geometry={ringGeometry} position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial side={DoubleSide} />
        </mesh>
        <mesh ref={pulse} position={[0, 0.54, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.8, 0.9, 48]} />
          <meshBasicMaterial color="#b8a5e8" transparent depthWrite={false} />
        </mesh>
        <sprite ref={status} position={[0, 2.05, 0]}>
          <spriteMaterial transparent depthTest={false} />
        </sprite>
        <sprite ref={name} position={[0, 0.3, 1.05]}>
          <spriteMaterial transparent depthTest={false} />
        </sprite>
        <group ref={sparks} visible={false}>
          {Array.from({ length: SPARKS }, (_, i) => (
            <mesh key={i} geometry={box}>
              <meshBasicMaterial color="#7ed9a0" />
            </mesh>
          ))}
        </group>
      </group>
      <mesh ref={trail} geometry={box} visible={false}>
        <meshBasicMaterial transparent depthWrite={false} blending={AdditiveBlending} />
      </mesh>
    </group>
  )
}

export default function Cores({ layout, ...props }) {
  return layout.cores.map((position, i) => <Core key={i} id={i + 1} position={position} {...props} />)
}
