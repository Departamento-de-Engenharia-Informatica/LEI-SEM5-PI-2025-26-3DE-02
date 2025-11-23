/**
 * Componente DockModel - Modelo 3D de uma doca (cais)
 * Sprint B - User Story 3.3.1
 * Performance optimized version
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'
// Wood planks texture maps for dock platform (will be bundled by Vite)
import DockColorMap from './docks/Planks023C_1K-JPG_Color.jpg'
import DockRoughnessMap from './docks/Planks023C_1K-JPG_Roughness.jpg'
import DockNormalMap from './docks/Planks023C_1K-JPG_NormalGL.jpg'
import DockMetalnessMap from './docks/Planks023C_1K-JPG_Metalness.jpg'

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
  const sizeMultiplier = 0.5
  group.position.set(position[0], position[1] * sizeMultiplier, position[2])
  if (rotation != null) {
    group.rotation.y = rotation
  }

  const halfWidth = dimensions[0]
  const halfHeight = dimensions[1]
  const halfDepth = dimensions[2]
  const fullWidth = halfWidth * 2 * sizeMultiplier
  const fullHeight = halfHeight * 2 * sizeMultiplier
  const fullDepth = halfDepth * 2 * sizeMultiplier

  const dockGeometry = new THREE.BoxGeometry(fullWidth, fullHeight, fullDepth)

  // Load realistic wood planks textures for dock platform
  const textureLoader = new THREE.TextureLoader()

  const colorMap = textureLoader.load(DockColorMap)
  const roughnessMap = textureLoader.load(DockRoughnessMap)
  const normalMap = textureLoader.load(DockNormalMap)
  const metalnessMap = textureLoader.load(DockMetalnessMap)

  // Set texture wrapping and repeat for proper tiling
  ;[colorMap, roughnessMap, normalMap, metalnessMap].forEach(tex => {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(fullWidth / 8, fullDepth / 8)
  })

  const dockMaterial = new THREE.MeshStandardMaterial({
    map: colorMap,
    roughnessMap: roughnessMap,
    normalMap: normalMap,
    metalnessMap: metalnessMap,
    color: '#8B7355',
    metalness: 0.1,
    roughness: 0.9,
    normalScale: new THREE.Vector2(0.5, 0.5),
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
  statusBar.position.set(0, fullHeight / 2 + 0.15, 0)
  group.add(statusBar)

  // Bollards - Performance optimized: Reuse geometries and materials
  const bollardSpacing = 10
  const numBollards = Math.max(1, Math.floor(fullWidth / bollardSpacing))

  const bollardBaseGeo = new THREE.CylinderGeometry(0.6, 0.7, 2.5, 8)
  const bollardBaseMat = new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.85, roughness: 0.25 })
  const bollardRingGeo = new THREE.TorusGeometry(0.7, 0.18, 8, 12)
  const bollardRingMat = new THREE.MeshStandardMaterial({ color: '#2C2C2C', metalness: 0.9, roughness: 0.15 })
  const bollardPlateGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.3, 8)
  const bollardPlateMat = new THREE.MeshStandardMaterial({ color: '#3A3A3A', metalness: 0.7, roughness: 0.4 })

  for (let i = 0; i < numBollards; i++) {
    for (let side of [-1, 1]) {
      const bollardGroup = new THREE.Group()
      const xPos = -fullWidth / 2 + (i + 0.5) * bollardSpacing
      const zPos = side * (fullDepth / 2 - 1.5)
      bollardGroup.position.set(xPos, fullHeight / 2, zPos)

      const base = new THREE.Mesh(bollardBaseGeo, bollardBaseMat)
      base.position.set(0, 1.25, 0)
      base.castShadow = true
      bollardGroup.add(base)

      const ring = new THREE.Mesh(bollardRingGeo, bollardRingMat)
      ring.position.set(0, 2.8, 0)
      ring.rotation.x = Math.PI / 2
      ring.castShadow = true
      bollardGroup.add(ring)

      const plate = new THREE.Mesh(bollardPlateGeo, bollardPlateMat)
      plate.position.set(0, 0.15, 0)
      plate.castShadow = true
      bollardGroup.add(plate)

      group.add(bollardGroup)
    }
  }

  // Lamps - Performance optimized: Reuse geometries
  const lampPositions = [fullWidth / 4, -fullWidth / 4]
  const hoverColor = new THREE.Color('#FFFFFF')

  const lampPoleGeo = new THREE.CylinderGeometry(0.15, 0.2, 6, 6)
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: '#4A4A4A', metalness: 0.5, roughness: 0.5 })
  const lampBulbGeo = new THREE.SphereGeometry(0.4, 8, 8)

  lampPositions.forEach((x) => {
    const lamp = new THREE.Group()
    lamp.position.set(x, fullHeight / 2, -fullDepth / 2 + 0.5)

    const pole = new THREE.Mesh(lampPoleGeo, lampPoleMat)
    pole.castShadow = true
    lamp.add(pole)

    const isAvailable = status === 'available'
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#FFFFAA',
      emissive: '#FFFFAA',
      emissiveIntensity: isAvailable ? 0.8 : 0.2,
    })
    const bulb = new THREE.Mesh(lampBulbGeo, bulbMat)
    bulb.position.set(0, 3.5, 0)
    lamp.add(bulb)

    const bulbLight = new THREE.PointLight('#FFFFAA', isAvailable ? 15 : 5, 20)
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
  const indicatorGlobeGeo = new THREE.SphereGeometry(0.5, 12, 12)
  const indicatorPillarGeo = new THREE.CylinderGeometry(0.3, 0.3, 2, 6)

  if (status) {
    const indicatorGroup = new THREE.Group()
    indicatorGroup.position.set(fullWidth / 2 - 1, fullHeight / 2 + 2, 0)

    const pillarMat = new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.6, roughness: 0.4 })
    const pillar = new THREE.Mesh(indicatorPillarGeo, pillarMat)
    pillar.castShadow = true
    indicatorGroup.add(pillar)

    indicatorMaterial = new THREE.MeshStandardMaterial({
      color: baseStatusColor,
      emissive: baseStatusColor,
      emissiveIntensity: 0.8,
    })
    const globe = new THREE.Mesh(indicatorGlobeGeo, indicatorMaterial)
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

