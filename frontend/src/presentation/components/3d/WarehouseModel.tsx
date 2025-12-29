/**
 * Componente WarehouseModel - Modelo 3D de um armazém
 * Sprint B - User Story 3.3.1
 * 
 * Supports GLTF model loading with procedural fallback
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'
import { modelLoader } from './loaders/ModelLoader'
import BrickColorMap from './warehouse_wall/Bricks101_1K-JPG_Color.jpg'
import BrickNormalMap from './warehouse_wall/Bricks101_1K-JPG_NormalGL.jpg'

// ============================================================================
// CONFIGURATION CONSTANTS
// ============================================================================

const CONTAINER_COLORS = ['#E74C3C', '#F39C12', '#27AE60', '#3498DB', '#8E44AD']

// ============================================================================
// INTERFACES
// ============================================================================

interface WarehouseModelProps extends Model3DProps {
  capacity?: number
  currentLoad?: number
  unitLabel?: string
  category?: 'yard' | 'warehouse'
}

export interface WarehouseModelInstance {
  object: THREE.Group
  onHover?: (hovered: boolean) => void
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const getLoadColor = (percentage: number) => {
  if (percentage >= 90) return '#F44336'
  if (percentage >= 70) return '#FF9800'
  return '#4CAF50'
}

/**
 * Create simple container mesh
 */
const createContainer = (w: number, h: number, d: number, color: string) => {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.85 })
  )
  mesh.castShadow = true
  return mesh
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const createWarehouseModel = ({
  position,
  dimensions,
  color,
  label,
  capacity = 1000,
  currentLoad = 500,
  unitLabel = 't',
  category = 'warehouse',
  rotation,
}: WarehouseModelProps): WarehouseModelInstance => {
  const group = new THREE.Group()
  group.position.set(position[0], position[1], position[2])
  if (rotation != null) {
    group.rotation.y = rotation
  }

  const loadPercentage = Math.min((currentLoad / capacity) * 100, 100)
  const loadColor = new THREE.Color(getLoadColor(loadPercentage))

  // ========================================
  // CONTAINER YARD (Simplified)
  // ========================================

  if (category === 'yard') {
    const yardGroup = new THREE.Group()

    // Container dimensions
    const contW = 2.5
    const contH = 2.6
    const contD = 6.0
    const gap = 0.3

    // Simplified grid - fewer containers
    const cols = Math.max(1, Math.floor((dimensions[0] - 1) / (contW + gap + 1)))
    const rows = Math.max(1, Math.floor((dimensions[2] - 1) / (contD + gap + 1)))
    const maxLayers = 3 // Reduced from 4
    const layers = Math.max(1, Math.round((loadPercentage / 100) * maxLayers))

    const startX = -((cols - 1) * (contW + gap)) / 2
    const startZ = -((rows - 1) * (contD + gap)) / 2

    // Create container stacks
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const stackH = Math.max(1, Math.min(maxLayers, layers))
        for (let k = 0; k < stackH; k++) {
          const x = startX + i * (contW + gap)
          const y = contH / 2 + k * contH
          const z = startZ + j * (contD + gap)
          const color = CONTAINER_COLORS[(i + j + k) % CONTAINER_COLORS.length]

          const container = createContainer(contW, contH, contD, color)
          container.position.set(x, y, z)
          yardGroup.add(container)
        }
      }
    }

    // Simplified gantry cranes
    const craneMat = new THREE.MeshStandardMaterial({ color: '#FF8C00', metalness: 0.3, roughness: 0.4 })
    const craneLegHeight = contH * (maxLayers + 1)
    const craneSpacing = Math.max(1, Math.floor(rows / 2))

    for (let r = 0; r < rows; r += craneSpacing) {
      const zPos = startZ + r * (contD + gap)
      const beamLength = cols * (contW + gap) + 4

      // Beam
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(beamLength, 0.3, 0.6),
        craneMat
      )
      beam.position.set(0, craneLegHeight + 0.2, zPos)
      beam.castShadow = true
      yardGroup.add(beam)

      // Legs (simplified - no trolley)
      const legL = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, craneLegHeight, 0.4),
        craneMat
      )
      legL.position.set(-beamLength / 2 + 0.8, craneLegHeight / 2, zPos)
      yardGroup.add(legL)

      const legR = legL.clone()
      legR.position.set(beamLength / 2 - 0.8, craneLegHeight / 2, zPos)
      yardGroup.add(legR)
    }

    // Ground plane
    const yardWidth = cols * (contW + gap) + 3
    const yardDepth = rows * (contD + gap) + 3
    const pavement = new THREE.Mesh(
      new THREE.PlaneGeometry(yardWidth, yardDepth),
      new THREE.MeshStandardMaterial({ color: '#3a3a3a', roughness: 0.95 })
    )
    pavement.rotation.x = -Math.PI / 2
    pavement.position.y = 0.01
    pavement.receiveShadow = true
    yardGroup.add(pavement)

    // Label
    const labelSprite = createTextSprite(label ?? 'Yard', { fontSize: 48, scale: 0.008 })
    labelSprite.position.set(0, maxLayers * contH + 1, 0)
    yardGroup.add(labelSprite)

    group.add(yardGroup)

    return {
      object: group,
      onHover: (hovered: boolean) => {
        yardGroup.traverse((o) => {
          if ((o as THREE.Mesh).material) {
            const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial
            m.emissive = hovered ? new THREE.Color('#111') : new THREE.Color('#000')
          }
        })
      },
    }
  }

  // ========================================
  // WAREHOUSE BUILDING
  // ========================================

  const width = Math.max(dimensions[0], 15)
  const height = Math.max(dimensions[1], 8)
  const depth = Math.max(dimensions[2], 18)

  // Load textures (simplified)
  const loader = new THREE.TextureLoader()
  const brickColor = loader.load(BrickColorMap)
  const brickNormal = loader.load(BrickNormalMap)

  brickColor.wrapS = brickColor.wrapT = THREE.RepeatWrapping
  brickNormal.wrapS = brickNormal.wrapT = THREE.RepeatWrapping
  brickColor.colorSpace = THREE.SRGBColorSpace

  const repeatX = width / 8
  const repeatY = height / 4
  brickColor.repeat.set(repeatX, repeatY)
  brickNormal.repeat.set(repeatX, repeatY)

  // Main building
  const buildingMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    metalness: 0.1,
    roughness: 0.9,
    map: brickColor,
    normalMap: brickNormal,
  })

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    buildingMat
  )
  building.position.y = height / 2
  building.castShadow = true
  building.receiveShadow = true
  group.add(building)

  // Roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, 0.4, depth + 0.5),
    new THREE.MeshStandardMaterial({ color: '#4a4a4a', metalness: 0.3, roughness: 0.8 })
  )
  roof.position.y = height + 0.2
  roof.castShadow = true
  group.add(roof)

  // Loading doors (simplified)
  const numDoors = Math.min(Math.floor(width / 4), 3)
  const doorWidth = 3.2
  const doorHeight = 4.5

  for (let i = 0; i < numDoors; i++) {
    const doorX = -(numDoors - 1) * doorWidth / 2 + (i * doorWidth)
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(doorWidth - 0.3, doorHeight, 0.15),
      new THREE.MeshStandardMaterial({ color: '#2c3e50', metalness: 0.6, roughness: 0.7 })
    )
    door.position.set(doorX, doorHeight / 2 + 0.3, -depth / 2 - 0.08)
    door.castShadow = true
    group.add(door)

    // Dock platform
    const dock = new THREE.Mesh(
      new THREE.BoxGeometry(doorWidth, 0.4, 2.0),
      new THREE.MeshStandardMaterial({ color: '#808080', roughness: 0.95 })
    )
    dock.position.set(doorX, 1.2, -depth / 2 - 1.5)
    dock.castShadow = true
    group.add(dock)
  }

  // Ground apron
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 4, depth + 4),
    new THREE.MeshStandardMaterial({ color: '#6b6b6b', roughness: 0.98 })
  )
  apron.rotation.x = -Math.PI / 2
  apron.position.y = 0.005
  apron.receiveShadow = true
  group.add(apron)

  // ========================================
  // LABELS & INDICATORS
  // ========================================

  const labelSprite = createTextSprite(`🏭 ${label ?? 'Warehouse'}`, {
    color: '#ffffff',
    fontSize: 48,
    scale: 0.01
  })
  labelSprite.position.set(0, height + 2.0, 0)
  group.add(labelSprite)

  const loadSprite = createTextSprite(
    `${loadPercentage.toFixed(0)}% (${currentLoad}/${capacity} ${unitLabel})`,
    {
      fontSize: 38,
      scale: 0.009,
      backgroundColor: 'rgba(0,0,0,0.6)',
      color: loadColor.getStyle(),
    }
  )
  loadSprite.position.set(0, dimensions[1] + 5.5, 0)
  loadSprite.visible = false
  group.add(loadSprite)

  // LED panel indicator
  const ledPanel = new THREE.Group()
  ledPanel.position.set(dimensions[0] / 2 + 0.2, dimensions[1] / 3, 0)

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 2, dimensions[2] * 0.3),
    new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.8, roughness: 0.2 })
  )
  frame.castShadow = true
  ledPanel.add(frame)

  const displayMat = new THREE.MeshStandardMaterial({
    color: loadColor,
    emissive: loadColor,
    emissiveIntensity: 0.7,
  })
  const display = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 1.8, dimensions[2] * 0.28),
    displayMat
  )
  display.position.x = 0.06
  ledPanel.add(display)

  const progressHeight = 1.8 * (loadPercentage / 100)
  const progress = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, progressHeight, dimensions[2] * 0.25),
    new THREE.MeshStandardMaterial({
      color: '#00FF00',
      emissive: '#00FF00',
      emissiveIntensity: 0.9,
    })
  )
  progress.position.set(0.08, -0.9 + progressHeight / 2, 0)
  ledPanel.add(progress)
  group.add(ledPanel)

  // ========================================
  // HOVER INTERACTION
  // ========================================

  const setHover = (hovered: boolean) => {
    buildingMat.color.set(hovered ? '#D4D4D4' : '#B0B0B0')
    // Removed loadSprite hover visibility - info now only shown via click + 'i' overlay
  }

  return {
    object: group,
    onHover: setHover,
  }
}

/**
 * Async version that tries to load GLTF model first, falls back to procedural
 */
export const createWarehouseModelAsync = async (props: WarehouseModelProps): Promise<WarehouseModelInstance> => {
  const modelType = props.category === 'yard' ? 'yard' : 'warehouse'

  try {
    const loadedModel = await modelLoader.loadModel(modelType)

    if (loadedModel) {
      const group = new THREE.Group()
      const warehouseMesh = loadedModel.scene.clone()

      // Apply position
      group.position.set(props.position[0], props.position[1], props.position[2])
      if (props.rotation != null) {
        group.rotation.y = props.rotation
      }

      // Scale to match dimensions
      const targetWidth = props.dimensions[0]
      const targetDepth = props.dimensions[2]
      warehouseMesh.scale.set(targetWidth / 10, 1, targetDepth / 10)

      group.add(warehouseMesh)

      // Add label
      if (props.label) {
        const labelSprite = createTextSprite(props.label, { fontSize: 48, scale: 0.01 })
        labelSprite.position.set(0, props.dimensions[1] + 2, 0)
        group.add(labelSprite)
      }

      console.log(`[WarehouseModel] Using GLTF model for ${modelType}`)

      return {
        object: group,
        onHover: (hovered: boolean) => {
          warehouseMesh.traverse((child: THREE.Object3D) => {
            if ((child as THREE.Mesh).material) {
              const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial
              if (mat.emissive) {
                mat.emissive.set(hovered ? '#111' : '#000')
              }
            }
          })
        }
      }
    }
  } catch (error) {
    console.warn(`[WarehouseModel] GLTF load failed for ${modelType}, using procedural fallback:`, error)
  }

  // Fallback to procedural model
  return createWarehouseModel(props)
}

export default createWarehouseModel
