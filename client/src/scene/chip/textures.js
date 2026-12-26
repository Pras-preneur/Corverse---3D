// Surfaces painted on a canvas, so the chip looks real without any image downloads.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

const cache = new Map()

function paint(key, width, height, draw) {
  if (cache.has(key)) return cache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  // A fixed seed keeps the pattern the same on every visit.
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  draw(canvas.getContext('2d'), width, height, random)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  texture.wrapS = texture.wrapT = RepeatWrapping
  cache.set(key, texture)
  return texture
}

// Brushed nickel-plated copper with laser-etched text.
export const lidTexture = () =>
  paint('lid', 1024, 1024, (c, w, h, random) => {
    c.fillStyle = '#b9bcc2'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = `rgba(${random() > 0.5 ? '255,255,255' : '60,64,72'},${random() * 0.12})`
      c.fillRect(random() * w, random() * h, 40 + random() * 220, 1)
    }
    c.fillStyle = '#3d4048'
    c.textAlign = 'center'
    c.font = '700 108px Manrope, sans-serif'
    c.fillText('COREVERSE', w / 2, 420)
    c.font = '600 62px "DM Mono", monospace'
    c.fillText('CV-8  ·  8 CORE', w / 2, 540)
    c.font = '400 38px "DM Mono", monospace'
    c.fillText('MULTI-CORE PROCESSOR', w / 2, 620)
    c.fillText('2026  OSPP', w / 2, 680)
  })

// Dense circuitry: thousands of tiny blocks in neat rows.
export const siliconTexture = (tint = '#3a4160') =>
  paint(`silicon${tint}`, 512, 512, (c, w, h, random) => {
    c.fillStyle = tint
    c.fillRect(0, 0, w, h)
    for (let y = 2; y < h; y += 8) {
      for (let x = 2; x < w; ) {
        const length = 4 + random() * 26
        const light = random()
        c.fillStyle = light > 0.5 ? `rgba(190,210,255,${(light - 0.5) * 0.5})` : `rgba(0,0,10,${light * 0.6})`
        c.fillRect(x, y, length, 5)
        x += length + 2
      }
    }
    c.strokeStyle = 'rgba(230,200,120,0.35)'
    c.lineWidth = 2
    for (let x = 0; x <= w; x += 128) c.strokeRect(x, 0, 128, h)
  })

// Circuit board: solder mask, copper traces and vias.
export const boardTexture = () =>
  paint('board', 1024, 1024, (c, w, h, random) => {
    c.fillStyle = '#0f3b2c'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(214,170,90,0.28)'
    c.fillStyle = 'rgba(214,170,90,0.55)'
    c.lineWidth = 3
    for (let i = 0; i < 170; i++) {
      let x = Math.round((random() * w) / 16) * 16
      let y = Math.round((random() * h) / 16) * 16
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 3; j++) {
        const step = (random() - 0.5) * 260
        if (j % 2) y += step
        else x += step
        c.lineTo(x, y)
      }
      c.stroke()
      c.beginPath()
      c.arc(x, y, 5, 0, Math.PI * 2)
      c.fill()
    }
  })

// What sits on top of a unit: memory is a fine grid, registers are rows, logic is irregular.
export const unitTexture = (kind) =>
  paint(`unit${kind}`, 256, 128, (c, w, h, random) => {
    c.fillStyle = '#3b4262'
    c.fillRect(0, 0, w, h)
    if (kind === 'memory') {
      for (let y = 6; y < h - 6; y += 9) {
        for (let x = 6; x < w - 6; x += 9) {
          c.fillStyle = random() > 0.15 ? '#aebbe8' : '#59638c'
          c.fillRect(x, y, 6, 6)
        }
      }
    } else if (kind === 'registers') {
      for (let y = 8; y < h - 8; y += 14) {
        for (let x = 8; x < w - 10; x += 15) {
          c.fillStyle = random() > 0.4 ? '#c9d4ff' : '#4c5578'
          c.fillRect(x, y, 12, 9)
        }
      }
    } else {
      for (let y = 6; y < h - 6; y += 10) {
        for (let x = 6; x < w - 8; ) {
          const length = 4 + random() * 22
          c.fillStyle = `rgba(200,214,255,${0.2 + random() * 0.7})`
          c.fillRect(x, y, Math.min(length, w - 6 - x), 7)
          x += length + 3
        }
      }
    }
    c.strokeStyle = '#e0c070'
    c.lineWidth = 4
    c.strokeRect(2, 2, w - 4, h - 4)
  })

// Matte black PCB for the desktop motherboard.
export const motherboardTexture = () =>
  paint('motherboard', 1024, 1024, (c, w, h, random) => {
    c.fillStyle = '#10151a'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(120,150,165,0.22)'
    c.lineWidth = 2
    for (let i = 0; i < 260; i++) {
      let x = random() * w
      let y = random() * h
      const gap = 6
      const run = 40 + random() * 220
      const turn = random() > 0.5 ? 1 : -1
      for (let lane = 0; lane < 4; lane++) {
        c.beginPath()
        c.moveTo(x, y + lane * gap)
        c.lineTo(x + run - lane * gap, y + lane * gap)
        c.lineTo(x + run + 40 - lane * gap, y + lane * gap + 40 * turn)
        c.stroke()
      }
    }
    c.fillStyle = 'rgba(215,185,110,0.5)'
    for (let i = 0; i < 1400; i++) {
      c.beginPath()
      c.arc(random() * w, random() * h, 2, 0, Math.PI * 2)
      c.fill()
    }
  })

// What the monitor on the desk is showing.
export const screenTexture = () =>
  paint('screen', 1024, 576, (c, w, h, random) => {
    c.fillStyle = '#0d1018'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#f4f0ed'
    c.font = '700 40px Manrope, sans-serif'
    c.fillText('CoreVerse · CPU monitor', 40, 66)
    const colors = ['#ff8f91', '#a9ddf2', '#b8a5e8', '#7ed9a0']
    for (let core = 0; core < 8; core++) {
      const x = 40 + (core % 4) * 240
      const y = 110 + Math.floor(core / 4) * 220
      c.strokeStyle = '#2a3042'
      c.lineWidth = 2
      c.strokeRect(x, y, 220, 190)
      c.strokeStyle = colors[core % 4]
      c.lineWidth = 4
      c.beginPath()
      for (let i = 0; i <= 20; i++) c.lineTo(x + i * 11, y + 180 - random() * 130)
      c.stroke()
      c.fillStyle = '#9aa0b4'
      c.font = '400 24px "DM Mono", monospace'
      c.fillText(`Core ${core + 1}`, x + 10, y + 30)
    }
  })

export function textTexture(text, color = '#e8ecf5') {
  return paint(`text${color}${text}`, 512, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 56px Manrope, sans-serif'
    c.fillText(text, w / 2, h / 2, w - 16)
  })
}
