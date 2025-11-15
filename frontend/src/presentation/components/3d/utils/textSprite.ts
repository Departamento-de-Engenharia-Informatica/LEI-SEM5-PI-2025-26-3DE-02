/**
 * Helper para criar sprites de texto em three.js puro.
 */

import * as THREE from 'three'

export interface TextSpriteOptions {
  fontSize?: number
  color?: string
  backgroundColor?: string
  padding?: number
  scale?: number
}

const toNearestPowerOfTwo = (value: number) => {
  let size = 1
  while (size < value) {
    size *= 2
  }
  return size
}

export const createTextSprite = (text: string, options: TextSpriteOptions = {}) => {
  const {
    fontSize = 48,
    color = '#FFFFFF',
    backgroundColor = 'rgba(0, 0, 0, 0.55)',
    padding = 16,
    scale = 0.02,
  } = options

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Unable to create 2D context for text sprite')
  }

  context.font = `600 ${fontSize}px Inter, Segoe UI, sans-serif`
  const metrics = context.measureText(text)
  const rawWidth = metrics.width + padding * 2
  const rawHeight = fontSize + padding * 2

  canvas.width = toNearestPowerOfTwo(rawWidth)
  canvas.height = toNearestPowerOfTwo(rawHeight)

  // Re-apply drawing settings after resizing the canvas
  context.font = `600 ${fontSize}px Inter, Segoe UI, sans-serif`
  context.textBaseline = 'middle'
  context.textAlign = 'left'

  // Background
  context.fillStyle = backgroundColor
  context.fillRect(0, 0, canvas.width, canvas.height)

  // Text
  context.fillStyle = color
  context.fillText(text, padding, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true

  const material = new THREE.SpriteMaterial({ map: texture, transparent: true })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set(canvas.width * scale, canvas.height * scale, 1)

  return sprite
}
