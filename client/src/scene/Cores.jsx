// Each core is drawn from the inside: its units light up for the process it is running.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Vector3 } from 'three'
import { useStore } from '../store/useStore.js'
import CoreDie from './chip/CoreDie.jsx'
import { box, setLabel } from './shared.js'

const SPARKS = 10
const BAR = 1.7

function Core({ id, position, frame, colors, bursts, focused, aside, onHover, onSelect }) {
  const bar = useRef()
  const edge = useRef()
  const pulse = useRef()
  const status = useRef()
  const name = useRef()
  const trail = useRef()
  const sparks = useRef()
  const activity = useRef({ mode: 'idle', color: '#a9ddf2' })
  useLayoutEffect(() => setLabel(name.current, `Core ${id}`, '#d5d1d3', focused ? 0.13 : 0.3), [id, focused])
  const scratch = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const { snapshot, age, duration, fraction, events, origins, reduced, speed } = frame.current
    if (!snapshot) return
    const core = snapshot.cores[id - 1]
    const process = core.pid ? snapshot.processes[core.pid] : null
    const effect = age < duration ? 1 - age / duration : 0
    const color = core.pid ? colors[core.pid] : '#a9ddf2'
    const playing = useStore.getState().playback.status === 'playing'

    // While paused the signals keep drifting slowly, so the core still reads as busy.
    activity.current = { mode: reduced ? 'idle' : core.status, color, speed: playing ? speed : 0.25, labels: focused }
    edge.current.color.set(core.status === 'idle' ? '#232838' : core.status === 'switching' ? '#b8a5e8' : color)
    edge.current.emissive.copy(edge.current.color)
    edge.current.emissiveIntensity = core.status === 'idle' ? 0 : 0.55

    bar.current.visible = core.status === 'running'
    if (bar.current.visible) {
      const burst = bursts[core.pid]
      const progress = Math.max(0.01, Math.min(1, (burst - process.remaining + fraction) / burst))
      bar.current.scale.x = BAR * progress
      bar.current.position.x = (BAR * (progress - 1)) / 2
      bar.current.material.color.set(color)
    }

    setLabel(
      status.current,
      core.status === 'idle' ? 'idle' : core.status === 'switching' ? 'saving registers' : `${core.pid} · ${process.remaining} left`,
      core.status === 'idle' ? '#747684' : '#f4f0ed',
      focused ? 0.13 : 0.36,
    )

    // Idle cores are already dark, so their label would only add clutter.
    status.current.visible = !aside && (focused || core.status !== 'idle')
    name.current.visible = !aside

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
      scratch.set(position[0], 0.6, position[2])
      trail.current.position.copy(origin).add(scratch).multiplyScalar(0.5)
      trail.current.scale.set(0.05, 0.05, origin.distanceTo(scratch))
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
        spark.position.set(Math.cos(angle) * spread, 0.6 + spread * (i % 2 ? 0.8 : 0.3), Math.sin(angle) * spread)
        spark.scale.setScalar(0.12 * effect)
      })
    }
  })

  const [x, , z] = position
  return (
    <group>
      <group position={[x, 0, z]}>
        <group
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
          <mesh geometry={box} position={[0, 0.02, 0]} scale={[1.84, 0.05, 1.84]}>
            <meshStandardMaterial color="#141828" metalness={0.65} roughness={0.4} />
          </mesh>
          <group position={[0, 0.045, 0]}>
            <CoreDie read={() => activity.current} />
          </group>
        </group>
        {/* Lit frame: the core's state at a glance */}
        {[[0, -0.95, 1.94, 0.05], [0, 0.95, 1.94, 0.05], [-0.95, 0, 0.05, 1.86], [0.95, 0, 0.05, 1.86]].map(([ex, ez, w, d], i) => (
          <mesh key={i} geometry={box} position={[ex, 0.05, ez]} scale={[w, 0.08, d]}>
            {i === 0 ? <meshStandardMaterial ref={edge} /> : <meshStandardMaterial color="#8d93a5" metalness={1} roughness={0.35} />}
          </mesh>
        ))}
        <mesh ref={bar} geometry={box} position={[0, 0.1, 0.95]} scale={[BAR, 0.05, 0.09]} visible={false}>
          <meshBasicMaterial toneMapped={false} />
        </mesh>
        <mesh ref={pulse} position={[0, 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.8, 0.9, 48]} />
          <meshBasicMaterial color="#b8a5e8" transparent depthWrite={false} />
        </mesh>
        <sprite ref={status} position={[0, focused ? 0.5 : 1.1, focused ? -1.15 : -0.3]}>
          <spriteMaterial transparent depthTest={false} />
        </sprite>
        <sprite ref={name} position={[0, 0.2, 1.12]}>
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

export default function Cores({ layout, focus, ...props }) {
  return layout.cores.map((position, i) => <Core key={i} id={i + 1} position={position} focused={focus === i + 1} aside={Boolean(focus) && focus !== i + 1} {...props} />)
}
