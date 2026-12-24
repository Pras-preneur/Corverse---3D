// Kept separate so low-graphics devices never download the effects library.
import { Bloom, EffectComposer } from '@react-three/postprocessing'

export default function Effects({ intensity, threshold }) {
  return (
    <EffectComposer>
      <Bloom intensity={intensity} luminanceThreshold={threshold} mipmapBlur />
    </EffectComposer>
  )
}
