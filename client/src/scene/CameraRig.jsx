// Camera presets, core focus and process following on top of orbit controls.
import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Vector3 } from 'three'

function viewFor(command, layout, aspect) {
  const { bounds, zones, cores } = layout
  // Distance at which both the board's width and depth fit the 40 degree view.
  const half = Math.tan((20 * Math.PI) / 180)
  const depth = bounds.depth + 1.5 // a little of the surrounding hardware stays in view
  const fit = Math.max(bounds.width / 2 / (half * aspect), depth / 2 / half) * 1.02 + depth * 0.12
  const center = [bounds.centerX, 0, 0]
  switch (command.type) {
    case 'top':
      return { position: [center[0], fit, 0.01], target: center }
    case 'queue': {
      const x = zones.ready.center[0]
      return { position: [x, 6, 6], target: [x, 0, 0] }
    }
    case 'core': {
      const [x, , z] = cores[command.id - 1]
      return { position: [x, 3.6, z + 2.5], target: [x, 0.1, z] }
    }
    default:
      return { position: [center[0], fit * 0.9, fit * 0.48], target: center }
  }
}

export default function CameraRig({ command, layout, registry, reduced }) {
  const controls = useRef()
  const goal = useRef(null)
  const offset = useRef(new Vector3())
  const { camera, size } = useThree()

  useEffect(() => {
    if (command.type === 'follow') {
      goal.current = { closeIn: true }
      return
    }
    const view = viewFor(command, layout, size.width / size.height)
    goal.current = { position: new Vector3(...view.position), target: new Vector3(...view.target) }
  }, [command, layout, size.width, size.height])

  useFrame((_, delta) => {
    const orbit = controls.current
    if (!orbit) return
    const blend = reduced ? 1 : 1 - Math.exp(-5 * delta)

    if (command.type === 'follow') {
      const cube = registry.current[command.pid]
      if (!cube) return
      // Move the target and camera together so the user's angle and zoom are kept.
      offset.current.copy(cube).sub(orbit.target).multiplyScalar(blend)
      orbit.target.add(offset.current)
      camera.position.add(offset.current)
      // Move in once when following starts; afterwards the user controls the zoom.
      if (goal.current) {
        offset.current.set(0, 6, 5).add(orbit.target)
        camera.position.lerp(offset.current, blend)
        if (camera.position.distanceTo(offset.current) < 0.1) goal.current = null
      }
    } else if (goal.current) {
      camera.position.lerp(goal.current.position, blend)
      orbit.target.lerp(goal.current.target, blend)
      if (camera.position.distanceTo(goal.current.position) < 0.02) goal.current = null
    }
    orbit.update()
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      maxPolarAngle={Math.PI / 2.15}
      minDistance={2}
      maxDistance={200}
      onStart={() => {
        goal.current = null
      }}
    />
  )
}
