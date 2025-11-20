/**
 * Componente DockModel - Modelo 3D de uma doca (cais)
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'

interface DockModelProps extends Model3DProps {
  status?: 'available' | 'occupied' | 'maintenance'
}

export interface DockModelInstance {
  object: THREE.Group
  onHover?: (hovered: boolean) => void
}

const statusColors: Record<string, string> = {
  available: '#4CAF50',
  occupied: '#FF9800',
  maintenance: '#F44336',
}

/**
 * Cria a doca como um THREE.Group independente.
 */
const createDockModel = ({ position, dimensions, color, label, status = 'available', rotation }: DockModelProps): DockModelInstance => {
  const group = new THREE.Group()
  // sizeMultiplier controls global scale for dock elements (set to 0.5 to make everything half-size)
  const sizeMultiplier = 0.5
  // Adjust group Y so the dock bottom stays at sea level after scaling
  group.position.set(position[0], position[1] * sizeMultiplier, position[2])
  // Apply optional Y rotation so dock can be parallel to port edges
  if (rotation != null) {
    group.rotation.y = rotation
  }

  // `dimensions` are half-sizes (halfWidth, halfHeight, halfDepth) from portDataService.
  const halfWidth = dimensions[0]
  const halfHeight = dimensions[1]
  const halfDepth = dimensions[2]
  // compute full sizes then apply size multiplier
  const fullWidth = halfWidth * 2 * sizeMultiplier
  const fullHeight = halfHeight * 2 * sizeMultiplier
  const fullDepth = halfDepth * 2 * sizeMultiplier

  const dockGeometry = new THREE.BoxGeometry(fullWidth, fullHeight, fullDepth)

  // Criar textura procedural de concreto realista com detalhes
  const concreteCanvas = document.createElement('canvas')
  concreteCanvas.width = 512
  concreteCanvas.height = 512
  const concreteCtx = concreteCanvas.getContext('2d')!
  concreteCtx.fillStyle = '#3d3d3d'
  concreteCtx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 2500; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const brightness = Math.random() * 40 - 20
    concreteCtx.fillStyle = `rgb(${61 + brightness}, ${61 + brightness}, ${61 + brightness})`
    concreteCtx.fillRect(x, y, Math.random() * 2 + 1, Math.random() * 2 + 1)
  }
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const radius = Math.random() * 50 + 25
    const gradient = concreteCtx.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, 'rgba(45, 45, 45, 0.4)')
    gradient.addColorStop(1, 'rgba(45, 45, 45, 0)')
    concreteCtx.fillStyle = gradient
    concreteCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const concreteTexture = new THREE.CanvasTexture(concreteCanvas)
  concreteTexture.wrapS = THREE.RepeatWrapping
  concreteTexture.wrapT = THREE.RepeatWrapping
  concreteTexture.repeat.set(fullWidth / 8, fullDepth / 8)

  const normalCanvas = document.createElement('canvas')
  normalCanvas.width = 512
  normalCanvas.height = 512
  const normalCtx = normalCanvas.getContext('2d')!
  normalCtx.fillStyle = '#8080ff'
  normalCtx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const val = Math.random() * 50 + 105
    normalCtx.fillStyle = `rgb(${val}, ${val}, 255)`
    normalCtx.fillRect(x, y, 2, 2)
  }
  const normalMap = new THREE.CanvasTexture(normalCanvas)
  normalMap.wrapS = THREE.RepeatWrapping
  normalMap.wrapT = THREE.RepeatWrapping
  normalMap.repeat.set(fullWidth / 8, fullDepth / 8)

  const dockMaterial = new THREE.MeshStandardMaterial({
    color: '#4a4a4a',
    metalness: 0.05,
    roughness: 0.95,
    map: concreteTexture,
    normalMap: normalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    envMapIntensity: 0.3,
  })
  const dockMesh = new THREE.Mesh(dockGeometry, dockMaterial)
  dockMesh.castShadow = true
  dockMesh.receiveShadow = true
  group.add(dockMesh)

  const baseStatusColor = new THREE.Color(statusColors[status] ?? color)
  const statusMaterial = new THREE.MeshStandardMaterial({
    color: baseStatusColor,
    emissive: baseStatusColor,
    emissiveIntensity: 0.4,
    metalness: 0.3,
    roughness: 0.6,
  })

  const statusBarGeometry = new THREE.BoxGeometry(fullWidth * 0.9, 0.1, fullDepth * 0.2)
  const statusBar = new THREE.Mesh(statusBarGeometry, statusMaterial)
  statusBar.position.set(0, fullHeight / 2 + 0.05, 0)
  group.add(statusBar)

  // Bollards (cabeços de amarração) - distribuídos ao longo da doca
  const bollardSpacing = 8
  const numBollards = Math.max(1, Math.floor(fullWidth / bollardSpacing))
  for (let i = 0; i < numBollards; i++) {
    for (let side of [-1, 1]) {
      const bollardGroup = new THREE.Group()
      const xPos = -fullWidth / 2 + (i + 0.5) * bollardSpacing
      const zPos = side * (fullDepth / 2 - 1.5)
      bollardGroup.position.set(xPos, fullHeight / 2, zPos)

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.7, 2.5, 16),
        new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.85, roughness: 0.25, envMapIntensity: 1.2 })
      )
      base.position.set(0, 1.25, 0)
      base.castShadow = true
      bollardGroup.add(base)

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.18, 12, 20),
        new THREE.MeshStandardMaterial({ color: '#2C2C2C', metalness: 0.9, roughness: 0.15, envMapIntensity: 1.5 })
      )
      ring.position.set(0, 2.8, 0)
      ring.rotation.x = Math.PI / 2
      ring.castShadow = true
      bollardGroup.add(ring)

      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 0.3, 16),
        new THREE.MeshStandardMaterial({ color: '#3A3A3A', metalness: 0.7, roughness: 0.4 })
      )
      plate.position.set(0, 0.15, 0)
      plate.castShadow = true
      bollardGroup.add(plate)

      group.add(bollardGroup)
    }
  }

  // Dock-mounted cranes removed per user request
  const lampPositions = [fullWidth / 4, -fullWidth / 4]
  const hoverColor = new THREE.Color('#FFFFFF')

  lampPositions.forEach((x) => {
    const lamp = new THREE.Group()
    lamp.position.set(x, fullHeight / 2, -fullDepth / 2 + 0.5)

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.2, 6, 8),
      new THREE.MeshStandardMaterial({ color: '#4A4A4A', metalness: 0.5, roughness: 0.5 })
    )
    pole.castShadow = true
    lamp.add(pole)

    const bulbMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFFAA',
      emissive: '#FFFFAA',
      emissiveIntensity: status === 'available' ? 0.8 : 0.2,
    })
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), bulbMaterial)
    bulb.position.set(0, 3.5, 0)
    lamp.add(bulb)

    const bulbLight = new THREE.PointLight('#FFFFAA', status === 'available' ? 15 : 5, 20)
    bulbLight.position.set(0, 3.5, 0)
    lamp.add(bulbLight)

    group.add(lamp)
  })

  if (label) {
    const labelSprite = createTextSprite(label, { fontSize: 64, scale: 0.012 })
    labelSprite.position.set(0, fullHeight + 2, 0)
    group.add(labelSprite)
  }

  let indicatorMaterial: THREE.MeshStandardMaterial | null = null

  if (status) {
    const indicatorGroup = new THREE.Group()
    indicatorGroup.position.set(fullWidth / 2 - 1, fullHeight / 2 + 2, 0)

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 2, 8),
      new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.6, roughness: 0.4 })
    )
    pillar.castShadow = true
    indicatorGroup.add(pillar)

    indicatorMaterial = new THREE.MeshStandardMaterial({
      color: baseStatusColor,
      emissive: baseStatusColor,
      emissiveIntensity: 0.8,
    })
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), indicatorMaterial)
    globe.position.set(0, 1.2, 0)
    indicatorGroup.add(globe)

    const globeLight = new THREE.PointLight(baseStatusColor, 10, 15)
    globeLight.position.set(0, 1.2, 0)
    indicatorGroup.add(globeLight)

    group.add(indicatorGroup)
  }

  const setHoverState = (isHovered: boolean) => {
    const targetColor = isHovered ? hoverColor : baseStatusColor
    statusMaterial.color.set(targetColor)
    statusMaterial.emissive.set(targetColor)
    if (indicatorMaterial) {
      indicatorMaterial.color.set(targetColor)
      indicatorMaterial.emissive.set(targetColor)
    }
  }

  return {
    object: group,
    onHover: setHoverState,
  }
}

export default createDockModel
