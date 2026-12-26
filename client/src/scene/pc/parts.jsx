// Small hardware parts shared by the PC on the Home page and the Simulator's motherboard.
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import { CylinderGeometry, DoubleSide, Object3D, Shape } from 'three'
import { textTexture } from '../chip/textures.js'
import { box, plane } from '../shared.js'

export const cylinder = new CylinderGeometry(0.5, 0.5, 1, 20)

export const Slab = ({ position, scale, rotation, children }) => (
  <mesh geometry={box} position={position} scale={scale} rotation={rotation}>{children}</mesh>
)

export const Metal = ({ color = '#b9bec8', roughness = 0.35 }) => <meshStandardMaterial color={color} metalness={1} roughness={roughness} />
export const Plastic = ({ color = '#14171d', roughness = 0.55 }) => <meshStandardMaterial color={color} metalness={0.25} roughness={roughness} />
export const Glow = ({ color, intensity = 1.6 }) => <meshStandardMaterial color="#111" emissive={color} emissiveIntensity={intensity} />

// Printed lettering laid flat on a surface.
export const Print = ({ text, position, width, color, rotation = [-Math.PI / 2, 0, 0] }) => (
  <mesh geometry={plane} position={position} rotation={rotation} scale={[width, (width * 96) / 512, 1]}>
    <meshBasicMaterial map={textTexture(text, color)} transparent depthWrite={false} side={DoubleSide} />
  </mesh>
)

// Many copies of one shape in a single draw call. `items` are [x, y, z, sx, sy, sz].
export function Instances({ items, geometry = box, children }) {
  const mesh = useRef()
  useLayoutEffect(() => {
    const dummy = new Object3D()
    items.forEach(([x, y, z, sx, sy, sz], i) => {
      dummy.position.set(x, y, z)
      dummy.scale.set(sx, sy, sz)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [items])
  return (
    <instancedMesh key={items.length} ref={mesh} args={[geometry, undefined, items.length]} castShadow receiveShadow>
      {children}
    </instancedMesh>
  )
}

// Aluminium electrolytic capacitors: dark sleeve with a silver cap.
export function Capacitors({ spots, radius = 0.4, height = 1, y = 0 }) {
  const [bodies, caps] = useMemo(
    () => [
      spots.map(([x, z]) => [x, y + height / 2, z, radius * 2, height, radius * 2]),
      spots.map(([x, z]) => [x, y + height + 0.03, z, radius * 1.8, 0.07, radius * 1.8]),
    ],
    [spots, radius, height, y],
  )
  return (
    <>
      <Instances items={bodies} geometry={cylinder}><meshStandardMaterial color="#2b2f3a" metalness={0.6} roughness={0.35} /></Instances>
      <Instances items={caps} geometry={cylinder}><Metal /></Instances>
    </>
  )
}

// A finned heatsink block.
export function Heatsink({ position, size, fins = 8, color = '#3a404c' }) {
  const [w, h, d] = size
  const items = useMemo(
    () => Array.from({ length: fins }, (_, i) => [-w / 2 + ((i + 0.5) * w) / fins, h * 0.65, 0, (w / fins) * 0.55, h * 0.7, d]),
    [w, h, d, fins],
  )
  return (
    <group position={position}>
      <Slab position={[0, h * 0.15, 0]} scale={[w, h * 0.3, d]}><Metal color={color} roughness={0.42} /></Slab>
      <Instances items={items}><Metal color={color} roughness={0.42} /></Instances>
    </group>
  )
}

// One memory module standing in its slot, long side along x.
export function RamStick({ position, length = 13, height = 3.6, light = '#8fd4ff', glow = 1.6, label = 'COREVERSE DDR5' }) {
  return (
    <group position={position}>
      <Slab position={[0, 0.15, 0]} scale={[length + 1, 0.3, 0.7]}><Plastic color="#0b0d11" /></Slab>
      <Slab position={[0, height / 2, 0]} scale={[length, height, 0.16]}><Plastic color="#12352a" /></Slab>
      <RoundedBox args={[length - 0.3, height * 0.72, 0.42]} radius={0.14} position={[0, height * 0.6, 0]}>
        <Metal color="#2a2f3a" roughness={0.4} />
      </RoundedBox>
      <Slab position={[0, height, 0]} scale={[length - 0.4, 0.28, 0.34]}><Glow color={light} intensity={glow} /></Slab>
      <Print text={label} position={[0, height * 0.6, 0.23]} width={length * 0.55} rotation={[0, 0, 0]} />
    </group>
  )
}

// A case or cooler fan that spins. It faces +z before `rotation` is applied.
export function Fan({ radius = 3, color = '#ff8f91', speed = 5, ...props }) {
  const rotor = useRef()
  useFrame((_, delta) => (rotor.current.rotation.z -= delta * speed))
  const blade = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(0.22, -0.08)
    shape.quadraticCurveTo(0.6, -0.32, 0.94, -0.16)
    shape.quadraticCurveTo(1, 0.16, 0.8, 0.34)
    shape.quadraticCurveTo(0.45, 0.16, 0.22, 0.14)
    return shape
  }, [])
  const size = radius * 2.2
  return (
    <group {...props}>
      {[[0, 1], [0, -1], [1, 0], [-1, 0]].map(([x, y]) => (
        <Slab key={`${x}${y}`} position={[(x * size) / 2, (y * size) / 2, 0]} scale={x ? [0.3, size + 0.3, 0.9] : [size + 0.3, 0.3, 0.9]}><Plastic /></Slab>
      ))}
      <mesh>
        <torusGeometry args={[radius * 1.02, radius * 0.05, 10, 56]} />
        <Glow color={color} />
      </mesh>
      <group ref={rotor}>
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} rotation={[0, 0, (i / 9) * Math.PI * 2]}>
            <mesh rotation={[0.45, 0, 0]} scale={radius * 0.96}>
              <shapeGeometry args={[blade]} />
              <meshStandardMaterial color="#c8d0e0" metalness={0.3} roughness={0.35} side={DoubleSide} transparent opacity={0.85} />
            </mesh>
          </group>
        ))}
        <mesh geometry={cylinder} rotation={[Math.PI / 2, 0, 0]} scale={[radius * 0.55, 0.7, radius * 0.55]}><Plastic color="#1b1f28" /></mesh>
      </group>
    </group>
  )
}
