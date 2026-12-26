import { useLayoutEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import { CUBE, slotPosition } from './layout.js'
import { box, setLabel } from './shared.js'

// A process travels as a small chip with gold contacts.
export default function ProcessCube({ pid, color, layout, focus, frame, registry, onHover }) {
  const group = useRef()
  const material = useRef()
  const label = useRef()

  useLayoutEffect(() => {
    const cube = group.current
    cube.position.set(...slotPosition(layout, 'new', 0))
    setLabel(label.current, pid, '#FFFFFF', 0.44)
    registry.current[pid] = cube.position
    return () => delete registry.current[pid]
  }, [pid, layout, registry])

  useFrame((_, delta) => {
    const { places, age, duration, events, speed, reduced } = frame.current
    const place = places?.[pid]
    if (!place) return
    const mine = events.filter((e) => e.pid === pid)
    const effect = age < duration ? 1 - age / duration : 0
    const has = (type) => mine.find((e) => e.type === type)

    // A finishing process stays on its core while the burst plays, then flies to the tray.
    const done = has('complete')
    const holding = !reduced && done && age < duration * 0.35
    const [x, y, z] = holding ? [layout.cores[done.core - 1][0], 0.95, layout.cores[done.core - 1][2]] : place.position

    const cube = group.current
    const rate = reduced ? 1000 : 6 * Math.max(1, speed)
    cube.position.x = MathUtils.damp(cube.position.x, x, rate, delta)
    cube.position.z = MathUtils.damp(cube.position.z, z, rate, delta)
    const distance = Math.hypot(x - cube.position.x, z - cube.position.z)
    cube.position.y = y + (reduced ? 0 : Math.min(distance * 0.35, 1.4))

    const arriving = !reduced && has('arrive') && effect > 0
    // On a core it shrinks, and steps aside when that core is being inspected.
    const onCore = place.zone === 'core' && !holding
    const size = onCore ? (focus ? 0 : 0.6) : 1
    cube.scale.setScalar(arriving ? Math.max(0.05, 1 - effect) : size)
    cube.visible = size > 0

    const preempted = has('preempt') && effect > 0
    material.current.color.set(preempted ? '#f2c078' : color)
    material.current.emissive.set(preempted ? '#f2c078' : color)
    material.current.emissiveIntensity = preempted ? 0.9 : 0.3
    material.current.opacity = place.zone === 'new' ? 0.3 : 1
    label.current.material.opacity = place.zone === 'new' ? 0.5 : 1
  })

  return (
    <group ref={group}>
      {[-1, 1].flatMap((side) => [-0.18, 0, 0.18].map((offset) => (
        <mesh key={`${side}${offset}`} geometry={box} position={[side * 0.34, -0.1, offset]} scale={[0.12, 0.05, 0.08]}>
          <meshStandardMaterial color="#d8ae55" metalness={1} roughness={0.3} />
        </mesh>
      )))}
      <mesh
        geometry={box}
        scale={[CUBE, CUBE * 0.55, CUBE]}
        onPointerOver={(e) => {
          e.stopPropagation()
          onHover({ type: 'process', pid })
        }}
        onPointerOut={() => onHover(null)}
      >
        <meshStandardMaterial ref={material} transparent metalness={0.3} roughness={0.4} />
      </mesh>
      <sprite ref={label} position={[0, 0.5, 0]}>
        <spriteMaterial transparent depthTest={false} />
      </sprite>
    </group>
  )
}
