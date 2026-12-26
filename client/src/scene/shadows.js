// Lets every solid object under `root` cast and catch shadows.
export function castShadows(root) {
  root.traverse((object) => {
    if (!object.isMesh || object.material.transparent || object.material.isMeshBasicMaterial) return
    object.castShadow = true
    object.receiveShadow = true
  })
}
