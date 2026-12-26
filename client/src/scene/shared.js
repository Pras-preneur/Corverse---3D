// Geometry and label textures shared by every object in the scene.
import { BoxGeometry, CanvasTexture, PlaneGeometry, SRGBColorSpace } from 'three'

export const box = new BoxGeometry(1, 1, 1)
export const plane = new PlaneGeometry(1, 1)

const textures = new Map()

export function labelTexture(text, color = '#f4f0ed') {
  const key = `${color}|${text}`
  if (textures.has(key)) return textures.get(key)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  const font = '500 48px "DM Mono", monospace'
  context.font = font
  canvas.width = Math.ceil(context.measureText(text).width) + 24
  canvas.height = 64
  context.font = font
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = 'rgba(12, 14, 20, 0.86)'
  context.beginPath()
  context.roundRect(0, 2, canvas.width, 60, 18)
  context.fill()
  context.fillStyle = color
  context.fillText(text, canvas.width / 2, 34)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  textures.set(key, texture)
  return texture
}

// Updates a sprite's text without going through React. An empty string hides it.
export function setLabel(sprite, text, color, height = 0.35) {
  sprite.visible = text !== ''
  const key = `${color}|${text}|${height}`
  if (!text || sprite.userData.key === key) return
  const texture = labelTexture(text, color)
  sprite.userData.key = key
  sprite.material.map = texture
  sprite.material.needsUpdate = true
  sprite.scale.set((texture.image.width / texture.image.height) * height, height, 1)
}
