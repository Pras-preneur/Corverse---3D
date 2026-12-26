// Soft studio reflections, generated on the device, so metal looks like metal.
import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { PMREMGenerator } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export default function Studio({ intensity = 0.55, shadows = 0, sun = [5, 9, 4] }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    const generator = new PMREMGenerator(gl)
    const target = generator.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = target.texture
    scene.environmentIntensity = intensity
    return () => {
      scene.environment = null
      target.dispose()
      generator.dispose()
    }
  }, [gl, scene, intensity])
  return (
    <>
      {/* `shadows` is half the width of the area that casts them; 0 turns them off. */}
      <directionalLight
        position={sun}
        intensity={1.6}
        castShadow={shadows > 0}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-shadows}
        shadow-camera-right={shadows}
        shadow-camera-top={shadows}
        shadow-camera-bottom={-shadows}
        shadow-camera-near={1}
        shadow-camera-far={300}
      />
      <directionalLight position={[-7, 4, -5]} intensity={0.5} color="#8fb4ff" />
    </>
  )
}
