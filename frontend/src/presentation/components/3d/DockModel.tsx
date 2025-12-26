/**
 * Componente DockModel - Modelo 3D de uma doca (cais)
 * Sprint B - User Story 3.3.1
 * 
 * Supports GLTF model loading with procedural fallback
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'
import { modelLoader } from './loaders/ModelLoader'
import DockColorMap from './docks/Planks023C_1K-JPG_Color.jpg'
import DockNormalMap from './docks/Planks023C_1K-JPG_NormalGL.jpg'

// ============================================================================
// CONFIGURATION CONSTANTS
// ============================================================================

const SIZE_MULTIPLIER = 0.5
const BOLLARD_COUNT = 4 // Reduced from dynamic calculation
const LAMP_COUNT = 2

const STATUS_COLORS: Record<string, string> = {
  available: '#4CAF50',
  occupied: '#FF9800',
  maintenance: '#F44336',
}

// ============================================================================
// INTERFACES
// ============================================================================

interface DockModelProps extends Model3DProps {
  status?: 'available' | 'occupied' | 'maintenance'
}

export interface DockModelInstance {
  object: THREE.Group
  onHover?: (hovered: boolean) => void
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Creates a simple material for dock elements (no complex PBR)
 */
const createSimpleMaterial = (baseColor: string, emissive = false) => {
  return new THREE.MeshStandardMaterial({
    color: baseColor,
    emissive: emissive ? baseColor : '#000000',
    emissiveIntensity: emissive ? 0.4 : 0,
    metalness: 0.3,
    roughness: 0.6,
  })
}

/**
 * Loads and configures wood texture for dock platform
 */
const loadDockTextures = (width: number, depth: number) => {
  const textureLoader = new THREE.TextureLoader()
  const colorMap = textureLoader.load(DockColorMap)
  const normalMap = textureLoader.load(DockNormalMap)

  // Configure texture tiling
  const repeat = width / 8
    ;[colorMap, normalMap].forEach(tex => {
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(repeat, depth / 8)
    })

  return { colorMap, normalMap }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const createDockModel = ({
  position,
  dimensions,
  color,
  label,
  status = 'available',
  rotation
}: DockModelProps): DockModelInstance => {
  const group = new THREE.Group()
  group.position.set(position[0], position[1] * SIZE_MULTIPLIER, position[2])
  if (rotation != null) {
    group.rotation.y = rotation
  }

  // Calculate dimensions
  const fullWidth = dimensions[0] * 2 * SIZE_MULTIPLIER
  const fullHeight = dimensions[1] * 2 * SIZE_MULTIPLIER
  const fullDepth = dimensions[2] * 2 * SIZE_MULTIPLIER

  // ========================================
  // DOCK PLATFORM
  // ========================================

  const dockGeometry = new THREE.BoxGeometry(fullWidth, fullHeight, fullDepth)
  const { colorMap, normalMap } = loadDockTextures(fullWidth, fullDepth)

  const dockMaterial = new THREE.MeshStandardMaterial({
    map: colorMap,
    normalMap: normalMap,
    color: '#8B7355',
    metalness: 0.1,
    roughness: 0.9,
    normalScale: new THREE.Vector2(0.5, 0.5),
  })

  const dockMesh = new THREE.Mesh(dockGeometry, dockMaterial)
  dockMesh.castShadow = true
  dockMesh.receiveShadow = true
  group.add(dockMesh)

  // ========================================
  // STATUS INDICATOR BAR
  // ========================================

  const baseStatusColor = new THREE.Color(STATUS_COLORS[status] ?? color)
  const statusMaterial = createSimpleMaterial(STATUS_COLORS[status] ?? color, true)

  const statusBar = new THREE.Mesh(
    new THREE.BoxGeometry(fullWidth * 0.9, 0.1, fullDepth * 0.2),
    statusMaterial
  )
  statusBar.position.set(0, fullHeight / 2 + 0.15, 0)
  group.add(statusBar)

  // ========================================
  // BOLLARDS (Simplified to 4 total)
  // ========================================

  const bollardGeo = new THREE.CylinderGeometry(0.6, 0.7, 2.5, 8)
  const bollardMat = new THREE.MeshStandardMaterial({
    color: '#1A1A1A',
    metalness: 0.85,
    roughness: 0.25
  })
  const ringGeo = new THREE.TorusGeometry(0.7, 0.18, 8, 12)

  const bollardSpacing = fullWidth / (BOLLARD_COUNT + 1)

  for (let i = 0; i < BOLLARD_COUNT; i++) {
    const side = i < BOLLARD_COUNT / 2 ? -1 : 1
    const xPos = -fullWidth / 2 + (i % (BOLLARD_COUNT / 2) + 1) * bollardSpacing
    const zPos = side * (fullDepth / 2 - 1.5)

    const bollardGroup = new THREE.Group()
    bollardGroup.position.set(xPos, fullHeight / 2, zPos)

    // Base cylinder
    const base = new THREE.Mesh(bollardGeo, bollardMat)
    base.position.y = 1.25
    base.castShadow = true
    bollardGroup.add(base)

    // Ring on top
    const ring = new THREE.Mesh(ringGeo, bollardMat)
    ring.position.y = 2.8
    ring.rotation.x = Math.PI / 2
    bollardGroup.add(ring)

    group.add(bollardGroup)
  }

  // ========================================
  // LAMPS
  // ========================================

  const lampPositions = [fullWidth / 4, -fullWidth / 4]
  const hoverColor = new THREE.Color('#FFFFFF')

  lampPositions.forEach((x) => {
    const lamp = new THREE.Group()
    lamp.position.set(x, fullHeight / 2, -fullDepth / 2 + 0.5)

    // Lamp pole
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.2, 6, 6),
      new THREE.MeshStandardMaterial({ color: '#4A4A4A' })
    )
    pole.castShadow = true
    lamp.add(pole)

    // Light bulb
    const isAvailable = status === 'available'
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 8, 8),
      new THREE.MeshStandardMaterial({
        color: '#FFFFAA',
        emissive: '#FFFFAA',
        emissiveIntensity: isAvailable ? 0.8 : 0.2,
      })
    )
    bulb.position.y = 3.5
    lamp.add(bulb)

    // Point light
    const bulbLight = new THREE.PointLight('#FFFFAA', isAvailable ? 15 : 5, 20)
    bulbLight.position.y = 3.5
    lamp.add(bulbLight)

    group.add(lamp)
  })

  // ========================================
  // STATUS INDICATOR GLOBE
  // ========================================

  let indicatorMaterial: THREE.MeshStandardMaterial | null = null

  if (status) {
    const indicator = new THREE.Group()
    indicator.position.set(fullWidth / 2 - 1, fullHeight / 2 + 2, 0)

    // Pillar
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 2, 6),
      new THREE.MeshStandardMaterial({ color: '#1A1A1A' })
    )
    pillar.castShadow = true
    indicator.add(pillar)

    // Status globe
    indicatorMaterial = createSimpleMaterial(STATUS_COLORS[status] ?? color, true)
    indicatorMaterial.emissiveIntensity = 0.8

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 12), indicatorMaterial)
    globe.position.y = 1.2
    indicator.add(globe)

    // Globe light
    const globeLight = new THREE.PointLight(baseStatusColor, 10, 15)
    globeLight.position.y = 1.2
    indicator.add(globeLight)

    group.add(indicator)
  }

  // ========================================
  // LABEL
  // ========================================

  if (label) {
    const labelSprite = createTextSprite(label, { fontSize: 64, scale: 0.012 })
    labelSprite.position.set(0, fullHeight + 2, 0)
    group.add(labelSprite)
  }

  // ========================================
  // HOVER INTERACTION
  // ========================================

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

/**
 * Async version that tries to load GLTF model first, falls back to procedural
 */
export const createDockModelAsync = async (props: DockModelProps): Promise<DockModelInstance> => {
  try {
    const loadedModel = await modelLoader.loadModel('dock')

    if (loadedModel) {
      const group = new THREE.Group()
      const dockMesh = loadedModel.scene.clone()

      // Apply position and rotation
      group.position.set(props.position[0], props.position[1] * SIZE_MULTIPLIER, props.position[2])
      if (props.rotation != null) {
        group.rotation.y = props.rotation
      }

      // Scale to match dimensions
      const targetWidth = props.dimensions[0] * 2 * SIZE_MULTIPLIER
      const targetDepth = props.dimensions[2] * 2 * SIZE_MULTIPLIER
      dockMesh.scale.set(targetWidth / 10, SIZE_MULTIPLIER, targetDepth / 10) // Assuming model is ~10 units

      group.add(dockMesh)

      // Add label
      if (props.label) {
        const labelSprite = createTextSprite(props.label, { fontSize: 64, scale: 0.012 })
        labelSprite.position.set(0, props.dimensions[1] * 2 + 2, 0)
        group.add(labelSprite)
      }

      // Add status indicator for GLTF model
      const statusColor = STATUS_COLORS[props.status ?? 'available']
      const statusMaterial = new THREE.MeshStandardMaterial({
        color: statusColor,
        emissive: statusColor,
        emissiveIntensity: 0.5,
      })
      const statusBar = new THREE.Mesh(
        new THREE.BoxGeometry(targetWidth * 0.9, 0.1, targetDepth * 0.2),
        statusMaterial
      )
      statusBar.position.set(0, props.dimensions[1] + 0.5, 0)
      group.add(statusBar)

      console.log('[DockModel] Using GLTF model')

      return {
        object: group,
        onHover: (hovered: boolean) => {
          dockMesh.traverse((child) => {
            if ((child as THREE.Mesh).material) {
              const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial
              if (mat.emissive) {
                mat.emissive.set(hovered ? '#222222' : '#000000')
              }
            }
          })
        }
      }
    }
  } catch (error) {
    console.warn('[DockModel] GLTF load failed, using procedural fallback:', error)
  }

  // Fallback to procedural model
  return createDockModel(props)
}

export default createDockModel
