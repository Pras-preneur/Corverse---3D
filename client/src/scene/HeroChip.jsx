// Decorative processor for the Home page. The simulator scene arrives separately.
import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { BoxGeometry } from 'three'

const box = new BoxGeometry(1, 1, 1)
const COLORS = ['#ff8f91', '#a9ddf2', '#b8a5e8', '#e8b6ca']

function Chip({ moving }) {
  const group = useRef()
  const cores = useRef([])
  useFrame(({ clock, pointer }) => {
    if (!moving) return
    const t = clock.elapsedTime
    // Sways on its own and leans towards the mouse.
    group.current.rotation.y += (Math.sin(t * 0.25) * 0.5 + pointer.x * 0.6 - group.current.rotation.y) * 0.05
    group.current.rotation.x += (-pointer.y * 0.2 - group.current.rotation.x) * 0.05
    group.current.position.y = Math.sin(t * 0.9) * 0.15
    cores.current.forEach((material, i) => {
      material.emissiveIntensity = 0.35 + 0.55 * Math.max(0, Math.sin(t * 1.4 + i * 1.6))
    })
  })

  return (
    <group ref={group}>
      <mesh geometry={box} scale={[6, 0.2, 6]} position={[0, -0.3, 0]}>
        <meshStandardMaterial color="#2a2f3d" metalness={0.25} roughness={0.4} />
      </mesh>
      <mesh geometry={box} scale={[3.6, 0.3, 3.6]}>
        <meshStandardMaterial color="#434a63" metalness={0.35} roughness={0.3} />
      </mesh>
      {COLORS.map((color, i) => (
        <mesh key={i} geometry={box} scale={[1.3, 0.4, 1.3]} position={[i % 2 ? 0.8 : -0.8, 0.35, i > 1 ? 0.8 : -0.8]}>
          <meshStandardMaterial ref={(m) => {
            cores.current[i] = m
          }} color="#181c26" emissive={color} emissiveIntensity={0.6} />
        </mesh>
      ))}
      {[-1.4, -0.7, 0, 0.7, 1.4].flatMap((offset) =>
        [
          [[offset, -0.18, 2.4], [0.06, 0.04, 1.2]],
          [[offset, -0.18, -2.4], [0.06, 0.04, 1.2]],
          [[2.4, -0.18, offset], [1.2, 0.04, 0.06]],
          [[-2.4, -0.18, offset], [1.2, 0.04, 0.06]],
        ].map(([position, scale]) => (
          <mesh key={position.join()} geometry={box} position={position} scale={scale}>
            <meshBasicMaterial color="#a9ddf2" />
          </mesh>
        )),
      )}
    </group>
  )
}

export default function HeroChip({ reducedMotion, lite, visible }) {
  return (
    <Canvas camera={{ position: lite ? [0, 6.5, 8.5] : [0, 5, 6.5], fov: 45 }} dpr={[1, lite ? 1 : 2]} frameloop={!visible ? 'never' : reducedMotion ? 'demand' : 'always'}>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 6, 3]} intensity={1.6} />
      <Chip moving={!reducedMotion} />
    </Canvas>
  )
}
