/**
 * Componente VesselModel - Modelo 3D de um navio
 * Sprint B - User Story 3.3.1
 * 
 * Supports GLTF model loading with procedural fallback
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'
import { modelLoader, ModelType } from './loaders/ModelLoader'
import { Material3DConfig } from '@/types/visualization'
import { OperationalStatus } from '@/domain/vessel-visit/entities/VesselVisit'
import RedColorMap from './red_paint_directory/PaintedMetal004_1K-JPG_Color.jpg'
import RedNormalMap from './red_paint_directory/PaintedMetal004_1K-JPG_NormalGL.jpg'

// ============================================================================
// CONFIGURATION CONSTANTS
// ============================================================================

const VESSEL_COLORS: Record<string, string> = {
  cargo: '#4169E1',
  container: '#DC143C',
  tanker: '#228B22',
  passenger: '#FFD700',
}

// Operational status color coding
const OPERATIONAL_STATUS_COLORS: Record<string, string> = {
  Waiting: '#FFA500',    // Orange - waiting for operations
  Loading: '#4CAF50',    // Green - actively loading
  Unloading: '#2196F3',  // Blue - actively unloading
  Completed: '#9E9E9E',  // Gray - operations completed
}

const CONTAINER_PALETTE = ['#E53935', '#1E88E5', '#43A047', '#FB8C00', '#8E24AA']

// ============================================================================
// INTERFACES
// ============================================================================

interface VesselModelProps extends Model3DProps {
  type?: 'cargo' | 'container' | 'tanker' | 'passenger'
  isDockedAt?: string
  operationalStatus?: OperationalStatus
  elementMaterial?: Material3DConfig
}

export interface VesselModelInstance {
  object: THREE.Group
  onHover?: (hovered: boolean) => void
  update?: (elapsed: number) => void
  setOperationalStatus?: (status: OperationalStatus) => void
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Load hull textures (simplified to 2 maps)
 */
const loadHullTextures = () => {
  const loader = new THREE.TextureLoader()
  const colorMap = loader.load(RedColorMap)
  const normalMap = loader.load(RedNormalMap)

  colorMap.colorSpace = THREE.SRGBColorSpace
  colorMap.wrapS = colorMap.wrapT = THREE.RepeatWrapping
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping

  return { colorMap, normalMap }
}

/**
 * Create hull material with optional textures
 */
const createHullMaterial = (
  textures?: { colorMap: THREE.Texture; normalMap: THREE.Texture },
  metalness = 0.3,
  roughness = 0.5
) => {
  return new THREE.MeshStandardMaterial({
    color: '#ffffff',
    metalness,
    roughness,
    map: textures?.colorMap,
    normalMap: textures?.normalMap,
  })
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const createVesselModel = ({
  position,
  dimensions,
  color,
  label,
  type = 'cargo',
  isDockedAt,
  operationalStatus,
  rotation,
  elementMaterial
}: VesselModelProps): VesselModelInstance => {
  const group = new THREE.Group()
  group.position.set(position[0], position[1], position[2])
  if (rotation != null) {
    group.rotation.y = rotation
  }

  const hullColor = new THREE.Color(VESSEL_COLORS[type] ?? color ?? '#4169E1')
  const hoverColor = new THREE.Color('#FFFF00')
  const hullMaterials: THREE.MeshStandardMaterial[] = []

  const textures = loadHullTextures()
  const baseRoughness = elementMaterial?.roughness ?? 0.5
  const baseMetalness = elementMaterial?.metalness ?? 0.3

  // ========================================
  // OPERATIONAL STATUS INDICATOR
  // ========================================
  
  // Create status indicator light (sphere on top of vessel)
  const statusColor = operationalStatus 
    ? OPERATIONAL_STATUS_COLORS[operationalStatus] 
    : '#FFFFFF'
  
  const statusIndicator = new THREE.Mesh(
    new THREE.SphereGeometry(1.2, 16, 16),
    new THREE.MeshStandardMaterial({
      color: statusColor,
      emissive: statusColor,
      emissiveIntensity: 0.8,
      metalness: 0.5,
      roughness: 0.3,
    })
  )
  statusIndicator.position.set(0, dimensions[1] + 6, 0)
  statusIndicator.castShadow = true
  group.add(statusIndicator)

  // Add point light to make the status more visible
  const statusLight = new THREE.PointLight(statusColor, 15, 25)
  statusLight.position.set(0, dimensions[1] + 6, 0)
  group.add(statusLight)

  // Store reference to status indicator for updates
  const statusIndicatorMat = statusIndicator.material as THREE.MeshStandardMaterial

  // ========================================
  // HULL STRUCTURE
  // ========================================

  // Main hull body
  const hullMat = createHullMaterial(textures, baseMetalness, baseRoughness)
  hullMaterials.push(hullMat)

  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0], dimensions[1] * 0.5, dimensions[2]),
    hullMat
  )
  hull.position.y = dimensions[1] * 0.1
  hull.castShadow = true
  hull.receiveShadow = true
  group.add(hull)

  // Lower hull (waterline)
  const lowerHull = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0] * 0.98, dimensions[1] * 0.25, dimensions[2] * 0.98),
    createHullMaterial(textures, baseMetalness * 0.8, Math.min(1, baseRoughness + 0.1))
  )
  lowerHull.position.y = -dimensions[1] * 0.15
  lowerHull.castShadow = true
  group.add(lowerHull)

  // Bow (prow)  
  const prow = new THREE.Mesh(
    new THREE.ConeGeometry(dimensions[1] * 0.35, 3, 6),
    hullMat
  )
  prow.position.set(dimensions[0] / 2 + 1.5, -dimensions[1] * 0.2, 0)
  prow.rotation.z = Math.PI / 2
  prow.castShadow = true
  group.add(prow)

  // Deck
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0] * 0.95, 0.2, dimensions[2] * 0.95),
    new THREE.MeshStandardMaterial({ color: '#7A7A7A', metalness: 0.45, roughness: 0.55 })
  )
  deck.position.y = dimensions[1] * 0.1
  deck.castShadow = true
  group.add(deck)

  // ========================================
  // SUPERSTRUCTURE (Simplified)
  // ========================================

  const superStructure = new THREE.Group()
  superStructure.position.set(-dimensions[0] * 0.35, dimensions[1] * 0.35, 0)

  // Main bridge structure (combined levels)
  const bridgeHeight = dimensions[1] * 1.8
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0] * 0.25, bridgeHeight, dimensions[2] * 0.65),
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', metalness: 0.3, roughness: 0.5 })
  )
  bridge.position.y = bridgeHeight / 2
  bridge.castShadow = true
  superStructure.add(bridge)

  // Windows (simplified to one row)
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#1E3A5F',
    transparent: true,
    opacity: 0.7,
    metalness: 0.95,
    roughness: 0.05,
  })

  for (let i = 0; i < 6; i++) {
    const window = new THREE.Mesh(
      new THREE.BoxGeometry(dimensions[0] * 0.015, dimensions[1] * 0.12, dimensions[2] * 0.03),
      windowMat
    )
    window.position.set(
      dimensions[0] * 0.13,
      bridgeHeight * 0.7,
      (i - 2.5) * dimensions[2] * 0.09
    )
    superStructure.add(window)
  }

  group.add(superStructure)

  // ========================================
  // FUNNEL & MAST
  // ========================================

  // Simplified funnel
  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1.2, 3.5, 12),
    new THREE.MeshStandardMaterial({ color: hullColor, metalness: 0.8, roughness: 0.3 })
  )
  funnel.position.set(-dimensions[0] / 3, dimensions[1] * 0.2 + 4, dimensions[2] * 0.2)
  funnel.castShadow = true
  group.add(funnel)

  // Simplified mast with radar
  const mastGroup = new THREE.Group()
  mastGroup.position.set(-dimensions[0] / 3, dimensions[1] * 0.2 + 5.8, -dimensions[2] * 0.2)

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.2, 6, 8),
    new THREE.MeshStandardMaterial({ color: '#A0A0A0', metalness: 0.75, roughness: 0.25 })
  )
  mast.castShadow = true
  mastGroup.add(mast)

  const radar = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.1, 1.2),
    new THREE.MeshStandardMaterial({ color: '#C0C0C0', metalness: 0.85, roughness: 0.2 })
  )
  radar.position.y = 3.5
  mastGroup.add(radar)
  group.add(mastGroup)

  // ========================================
  // TYPE-SPECIFIC CARGO
  // ========================================

  if (type === 'container') {
    const containerGroup = new THREE.Group()
    containerGroup.position.set(dimensions[0] * 0.15, dimensions[1] * 0.2, 0)

    // Simplified: 2 rows instead of 4
    for (let row = 0; row < 2; row++) {
      for (let col = -1; col <= 1; col++) {
        const colorIdx = (row * 3 + col + 1) % CONTAINER_PALETTE.length
        const container = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 2, dimensions[2] * 0.5),
          new THREE.MeshStandardMaterial({
            color: CONTAINER_PALETTE[colorIdx],
            metalness: 0.5,
            roughness: 0.55
          })
        )
        container.position.set(col * 2, 0.6 + row * 2.2, 0)
        container.castShadow = true
        containerGroup.add(container)
      }
    }
    group.add(containerGroup)
  }

  if (type === 'tanker') {
    // Simplified: 2 tanks instead of 3
    const tanksGroup = new THREE.Group()
    tanksGroup.position.set(dimensions[0] * 0.1, dimensions[1] * 0.3, 0)

      ;[-1.5, 1.5].forEach((x) => {
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(dimensions[2] * 0.35, dimensions[2] * 0.35, dimensions[0] * 0.4, 16),
          new THREE.MeshStandardMaterial({ color: '#2E7D32', metalness: 0.8, roughness: 0.2 })
        )
        tank.position.x = x
        tank.rotation.z = Math.PI / 2
        tank.castShadow = true
        tanksGroup.add(tank)
      })
    group.add(tanksGroup)
  }

  // ========================================
  // LABELS
  // ========================================

  if (label) {
    const labelSprite = createTextSprite(label, { fontSize: 56, scale: 0.012 })
    labelSprite.position.set(0, dimensions[1] + 8, 0)
    group.add(labelSprite)
  }

  const statusSprite = createTextSprite(
    isDockedAt ? `Docked at: ${isDockedAt}` : 'Anchored',
    {
      fontSize: 40,
      scale: 0.01,
      backgroundColor: 'rgba(0,0,0,0.65)',
      color: isDockedAt ? '#4CAF50' : '#FF9800',
    }
  )
  statusSprite.position.set(0, dimensions[1] + 10, 0)
  statusSprite.visible = false
  group.add(statusSprite)

  // ========================================
  // LIGHTING
  // ========================================

  // Navigation lights
  const navLightPort = new THREE.PointLight('red', 8, 15)
  navLightPort.position.set(dimensions[0] / 2, dimensions[1] * 0.5, 0)
  group.add(navLightPort)

  const navLightStarboard = new THREE.PointLight('green', 8, 15)
  navLightStarboard.position.set(-dimensions[0] / 2, dimensions[1] * 0.5, 0)
  group.add(navLightStarboard)

  // ========================================
  // INTERACTION & ANIMATION
  // ========================================

  const baseY = position[1]

  const onHover = (hovered: boolean) => {
    hullMaterials.forEach(mat => {
      if (hovered) {
        mat.emissive = hoverColor.clone()
        mat.emissiveIntensity = 0.3
      } else {
        mat.emissive.set('#000000')
        mat.emissiveIntensity = 0
      }
      mat.needsUpdate = true
    })
  }

  const update = (elapsed: number) => {
    // Animate status indicator based on operational status
    if (operationalStatus === OperationalStatus.Loading || operationalStatus === OperationalStatus.Unloading) {
      // Pulsing animation for active operations
      const pulse = Math.sin(elapsed * 3) * 0.5 + 0.5
      statusIndicatorMat.emissiveIntensity = 0.5 + pulse * 0.5
      statusLight.intensity = 10 + pulse * 10
    } else if (operationalStatus === OperationalStatus.Waiting) {
      // Slow pulse for waiting
      const pulse = Math.sin(elapsed * 1.5) * 0.5 + 0.5
      statusIndicatorMat.emissiveIntensity = 0.4 + pulse * 0.4
      statusLight.intensity = 8 + pulse * 7
    } else {
      // Steady light for completed or no status
      statusIndicatorMat.emissiveIntensity = 0.6
      statusLight.intensity = 12
    }

    if (isDockedAt) {
      group.rotation.z = 0
      group.position.y = baseY
      return
    }
    // Gentle bobbing for anchored ships
    group.rotation.z = Math.sin(elapsed * 0.5) * 0.05
    group.position.y = baseY + Math.sin(elapsed * 0.8) * 0.3
  }

  const setOperationalStatus = (newStatus: OperationalStatus) => {
    const newColor = OPERATIONAL_STATUS_COLORS[newStatus]
    statusIndicatorMat.color.set(newColor)
    statusIndicatorMat.emissive.set(newColor)
    statusLight.color.set(newColor)
  }

  return {
    object: group,
    onHover,
    update,
    setOperationalStatus,
  }
}

/**
 * Async version that tries to load GLTF model first, falls back to procedural
 */
export const createVesselModelAsync = async (props: VesselModelProps): Promise<VesselModelInstance> => {
  // Map vessel type to model type
  const typeMap: Record<string, ModelType> = {
    'cargo': 'vessel-cargo',
    'container': 'vessel-container',
    'tanker': 'vessel-tanker',
    'passenger': 'vessel-passenger',
  }

  const modelType = typeMap[props.type || 'cargo'] || 'vessel-cargo'

  try {
    const loadedModel = await modelLoader.loadModel(modelType)

    if (loadedModel) {
      const group = new THREE.Group()
      const vesselMesh = loadedModel.scene.clone()

      // Apply position and rotation
      group.position.set(props.position[0], props.position[1], props.position[2])
      if (props.rotation != null) {
        group.rotation.y = props.rotation
      }

      // Scale to match dimensions
      const targetLength = props.dimensions[0]
      vesselMesh.scale.setScalar(targetLength / 50) // Assuming model is ~50 units long

      group.add(vesselMesh)

      // Add label
      if (props.label) {
        const labelSprite = createTextSprite(props.label, { fontSize: 64, scale: 0.012 })
        labelSprite.position.set(0, props.dimensions[1] + 5, 0)
        group.add(labelSprite)
      }

      console.log(`[VesselModel] Using GLTF model for ${modelType}`)

      const dummyTime = { current: 0 }

      return {
        object: group,
        onHover: (hovered: boolean) => {
          vesselMesh.traverse((child: THREE.Object3D) => {
            if ((child as THREE.Mesh).material) {
              const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial
              if (mat.emissive) {
                mat.emissive.set(hovered ? '#222' : '#000')
              }
            }
          })
        },
        update: (dt: number) => {
          // Gentle bobbing animation for GLTF model
          dummyTime.current += dt
          group.position.y = props.position[1] + Math.sin(dummyTime.current) * 0.2
        }
      }
    }
  } catch (error) {
    console.warn(`[VesselModel] GLTF load failed for ${modelType}, using procedural fallback:`, error)
  }

  // Fallback to procedural model
  return createVesselModel(props)
}

export default createVesselModel
