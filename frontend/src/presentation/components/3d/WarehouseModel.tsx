/**
 * Componente WarehouseModel - Modelo 3D de um armazém
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'
// Brick wall texture maps for warehouse walls (will be bundled by Vite)
import BrickColorMap from './warehouse_wall/Bricks101_1K-JPG_Color.jpg'
import BrickRoughnessMap from './warehouse_wall/Bricks101_1K-JPG_Roughness.jpg'
import BrickNormalMap from './warehouse_wall/Bricks101_1K-JPG_NormalGL.jpg'
// (AmbientOcclusion and Displacement exist but skipped for simplicity)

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

const getLoadColor = (percentage: number) => {
  if (percentage >= 90) return '#F44336'
  if (percentage >= 70) return '#FF9800'
  return '#4CAF50'
}

const createWarehouseModel = ({
  position,
  dimensions,
  color,
  label,
  capacity = 1000,
  currentLoad = 500,
  unitLabel = 't',
  category = 'warehouse',
}: WarehouseModelProps): WarehouseModelInstance => {
  const group = new THREE.Group()
  group.position.set(position[0], position[1], position[2])

  const loadPercentage = Math.min((currentLoad / capacity) * 100, 100)
  const loadColor = new THREE.Color(getLoadColor(loadPercentage))

  if (category === 'yard') {
    // Render a more realistic container yard: dense grid of containers, gantry cranes and trucks
    const yardGroup = new THREE.Group()
    yardGroup.position.set(0, 0, 0)

    const loadPercentage = Math.min((currentLoad / capacity) * 100, 100)

    // container footprint (meters roughly scaled for scene)
    const contW = 2.5
    const contH = 2.6
    const contD = 6.0
    const gap = 0.2

    const cols = Math.max(1, Math.floor((dimensions[0] - 1) / (contW + gap)))
    const rows = Math.max(1, Math.floor((dimensions[2] - 1) / (contD + gap)))

    // layers: map loadPercentage to up to 6 layers
    const maxLayers = 6
    const layers = Math.max(1, Math.round((loadPercentage / 100) * maxLayers))

    const startX = -((cols - 1) * (contW + gap)) / 2
    const startZ = -((rows - 1) * (contD + gap)) / 2

    // container color palette
    const containerColors = ['#E74C3C', '#F39C12', '#27AE60', '#3498DB', '#8E44AD', '#95A5A6']

    // Procedural container & truck creation (no external GLTF required)
    const createContainerMesh = (w: number, h: number, d: number, hex: string) => {
      const g = new THREE.Group()
      const bodyMat = new THREE.MeshStandardMaterial({ color: hex, metalness: 0.05, roughness: 0.85, emissive: new THREE.Color(hex), emissiveIntensity: 0.04 })
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat)
      body.castShadow = true
      body.receiveShadow = true
      g.add(body)

      // Add simple ribbing on container sides for detail
      const ribMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.2, roughness: 0.7 })
      const ribCount = 6
      for (let r = 0; r < ribCount; r++) {
        const rx = -w / 2 + (r + 0.5) * (w / ribCount)
        const rib = new THREE.Mesh(new THREE.BoxGeometry(w / ribCount * 0.85, h * 0.97, 0.02), ribMat)
        rib.position.set(0, 0, d / 2 + 0.011)
        rib.rotation.y = 0
        rib.position.x = rx
        rib.castShadow = false
        rib.receiveShadow = false
        g.add(rib)
      }

      // corner posts
      const postMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.3, roughness: 0.6 })
      const postGeo = new THREE.CylinderGeometry(0.06, 0.06, h * 1.05, 6)
      const corners = [
        [-w / 2 + 0.06, 0, -d / 2 + 0.06],
        [w / 2 - 0.06, 0, -d / 2 + 0.06],
        [-w / 2 + 0.06, 0, d / 2 - 0.06],
        [w / 2 - 0.06, 0, d / 2 - 0.06],
      ]
      corners.forEach(([cx, cy, cz]) => {
        const p = new THREE.Mesh(postGeo, postMat)
        p.position.set(cx, cy, cz)
        p.castShadow = true
        g.add(p)
      })

      // Tag for debugging/selection
      g.userData = { type: 'container', width: w, height: h, depth: d }
      return g
    }

    const createTruckMesh = (w: number, h: number, d: number, hex: string) => {
      const g = new THREE.Group()
      const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, h * 0.9, d * 0.6), new THREE.MeshStandardMaterial({ color: hex, metalness: 0.2, roughness: 0.4 }))
      cab.position.set(-w * 0.2, 0.45, 0)
      cab.castShadow = true
      g.add(cab)
      const trailer = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, h * 0.7, d * 0.9), new THREE.MeshStandardMaterial({ color: '#333333', metalness: 0.2, roughness: 0.6 }))
      trailer.position.set(w * 0.3, 0.35, 0)
      trailer.castShadow = true
      g.add(trailer)
      g.userData = { type: 'truck', width: w, height: h, depth: d }
      return g
    }

    // create containers in grid with variable stack heights
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        // randomize stack height but keep average equal to layers
        const stackH = Math.max(1, Math.min(maxLayers, Math.round(layers * (0.7 + Math.random() * 0.6))))
        for (let k = 0; k < stackH; k++) {
          const x = startX + i * (contW + gap)
          const y = contH / 2 + k * contH
          const z = startZ + j * (contD + gap)

          const color = containerColors[(i + j + k) % containerColors.length]
          const containerMesh = createContainerMesh(contW, contH, contD, color)
          containerMesh.position.set(x, y, z)
          yardGroup.add(containerMesh)
        }
      }
    }

    // Add simple gantry cranes across some rows
    const craneMat = new THREE.MeshStandardMaterial({ color: '#FF8C00', metalness: 0.3, roughness: 0.4 })
    const craneLegHeight = contH * (maxLayers + 1)
    const craneSpacingRows = Math.max(1, Math.floor(rows / 4))
    for (let r = 0; r < rows; r += craneSpacingRows) {
      const zPos = startZ + r * (contD + gap)
      const beamLength = cols * (contW + gap) + 4
      const beam = new THREE.Mesh(new THREE.BoxGeometry(beamLength, 0.3, 0.6), craneMat)
      beam.position.set(0, craneLegHeight + 0.2, zPos)
      beam.castShadow = true
      yardGroup.add(beam)

      // legs
      const legLeft = new THREE.Mesh(new THREE.BoxGeometry(0.4, craneLegHeight, 0.4), craneMat)
      legLeft.position.set(-beamLength / 2 + 0.8, craneLegHeight / 2, zPos)
      yardGroup.add(legLeft)
      const legRight = legLeft.clone()
      legRight.position.set(beamLength / 2 - 0.8, craneLegHeight / 2, zPos)
      yardGroup.add(legRight)

      // trolley (simple box)
      const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: '#333', metalness: 0.6, roughness: 0.3 }))
      trolley.position.set(0, craneLegHeight + 0.05, zPos)
      yardGroup.add(trolley)
    }

    // Add a few small trucks (simple boxes) on perimeter lanes
    const truckMat = new THREE.MeshStandardMaterial({ color: '#222', metalness: 0.3, roughness: 0.6 })
    const trucks = Math.max(1, Math.floor((cols * rows) / 20))
    for (let t = 0; t < trucks; t++) {
      const tx = startX + (Math.random() * cols) * (contW + gap)
      const tz = startZ + (Math.random() * rows) * (contD + gap)
      const truckMesh = createTruckMesh(1.2, 0.8, 2.2, '#222')
      truckMesh.position.set(tx, 0.4, tz + contD / 2 + 1)
      yardGroup.add(truckMesh)
    }

    // Replace previous simple label with a yard label and realistic bay markings
    const yardLabel = label ?? 'Yard'
    const labelSprite = createTextSprite(yardLabel, { fontSize: 48, scale: 0.008 })
    labelSprite.position.set(0, Math.max(4, maxLayers * contH + 0.8), 0)
    yardGroup.add(labelSprite)

    // Yard pavement with markings (centered under the containers)
    const yardWidth = cols * (contW + gap) + 3
    const yardDepth = rows * (contD + gap) + 3
    const pavementGeo = new THREE.PlaneGeometry(yardWidth, yardDepth)
    const pavementMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.95 })
    const pavement = new THREE.Mesh(pavementGeo, pavementMat)
    pavement.rotation.x = -Math.PI / 2
    pavement.position.set(0, 0.01, 0)
    pavement.receiveShadow = true
    yardGroup.add(pavement)

    // Bay number markings along the near edge
    const numberMat = new THREE.MeshBasicMaterial({ color: 0xffff00, depthWrite: false })
    for (let c = 0; c < cols; c++) {
      const markGeo = new THREE.PlaneGeometry(0.6, 0.6)
      const mark = new THREE.Mesh(markGeo, numberMat)
      mark.rotation.x = -Math.PI / 2
      const mx = startX + c * (contW + gap)
      mark.position.set(mx, 0.06, -yardDepth / 2 + 1)
      mark.renderOrder = 1 // Render after pavement
      yardGroup.add(mark)
    }

    // label (single yard label already added above)

    // final grouping: attach yard to main group so `group.position` applies
    group.add(yardGroup)
    const yardHover = (hovered: boolean) => {
      yardGroup.traverse((o) => {
        if ((o as THREE.Mesh).material) {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial
          if (hovered) m.emissive = new THREE.Color(0x111111)
          else m.emissive = new THREE.Color(0x000000)
        }
      })
    }

    return {
      object: group,
      onHover: yardHover,
    }
  }
  // Warehouse design inspired by PortGeometryFactory (procedural, no GLTF)
  const width = Math.max(dimensions[0], 15)
  const height = Math.max(dimensions[1], 8)
  const depth = Math.max(dimensions[2], 18)

  // Load brick wall textures for warehouse exterior
  const brickLoader = new THREE.TextureLoader()
  const brickColor = brickLoader.load(BrickColorMap, () => console.log('[Warehouse] Brick texture loaded'))
  const brickRoughness = brickLoader.load(BrickRoughnessMap)
  const brickNormal = brickLoader.load(BrickNormalMap)
  
  brickColor.wrapS = brickColor.wrapT = THREE.RepeatWrapping
  brickRoughness.wrapS = brickRoughness.wrapT = THREE.RepeatWrapping
  brickNormal.wrapS = brickNormal.wrapT = THREE.RepeatWrapping
  brickColor.colorSpace = THREE.SRGBColorSpace
  
  // Scale texture repeat based on warehouse dimensions for realistic brick size
  // Assume brick texture at 1K represents ~2m x 2m of real wall
  const repeatX = Math.max(1, width / 8)
  const repeatY = Math.max(1, height / 4)
  const repeatZ = Math.max(1, depth / 8)
  
  brickColor.repeat.set(repeatX, repeatY)
  brickRoughness.repeat.set(repeatX, repeatY)
  brickNormal.repeat.set(repeatX, repeatY)

  // Main warehouse body - Industrial brick walls
  const buildingGeo = new THREE.BoxGeometry(width, height, depth)
  const buildingMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', // white base lets brick texture show through
    metalness: 0.1,
    roughness: 0.9,
    map: brickColor,
    roughnessMap: brickRoughness,
    normalMap: brickNormal,
  })
  const building = new THREE.Mesh(buildingGeo, buildingMat)
  building.position.set(0, height / 2, 0)
  building.castShadow = true
  building.receiveShadow = true
  group.add(building)

  // Keep a reference for hover behaviour
  const shellMaterial = buildingMat

  // Flat roof with slight overhang - dark gray
  const roofGeo = new THREE.BoxGeometry(width + 0.5, 0.4, depth + 0.5)
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4a4a4a, metalness: 0.3, roughness: 0.8 })
  const roof = new THREE.Mesh(roofGeo, roofMat)
  roof.position.set(0, height + 0.2, 0)
  roof.castShadow = true
  group.add(roof)

  // Horizontal bands on walls
  const numBands = 4
  for (let i = 0; i < numBands; i++) {
    const bandHeight = 0.12
    const bandY = (height / numBands) * (i + 1) - bandHeight / 2
    const bandGeo = new THREE.BoxGeometry(width + 0.02, bandHeight, depth + 0.02)
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xb8b3aa, metalness: 0.05, roughness: 0.95 })
    const band = new THREE.Mesh(bandGeo, bandMat)
    band.position.set(0, bandY, 0)
    group.add(band)
  }

  // Loading dock doors (roll-up)
  const numDoors = Math.min(Math.floor(width / 4), 4)
  const doorWidth = 3.2
  const doorHeight = 4.5
  for (let i = 0; i < numDoors; i++) {
    const doorX = - (numDoors - 1) * doorWidth / 2 + (i * doorWidth)
    const doorGeo = new THREE.BoxGeometry(doorWidth - 0.3, doorHeight, 0.15)
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, metalness: 0.6, roughness: 0.7 })
    const door = new THREE.Mesh(doorGeo, doorMat)
    door.position.set(doorX, doorHeight / 2 + 0.3, -depth / 2 - 0.08)
    door.castShadow = true
    group.add(door)

    // Horizontal segments
    const numSegments = 15
    for (let s = 0; s < numSegments; s++) {
      const segGeo = new THREE.BoxGeometry(doorWidth - 0.3, 0.05, 0.18)
      const segMat = new THREE.MeshStandardMaterial({ color: 0x34495e, metalness: 0.7, roughness: 0.6 })
      const segment = new THREE.Mesh(segGeo, segMat)
      segment.position.set(doorX, 0.3 + (doorHeight / numSegments) * s, -depth / 2 - 0.09)
      group.add(segment)
    }

    // Dock platform
    const dockGeo = new THREE.BoxGeometry(doorWidth, 0.4, 2.0)
    const dockMat = new THREE.MeshStandardMaterial({ color: 0x808080, roughness: 0.95 })
    const dock = new THREE.Mesh(dockGeo, dockMat)
    dock.position.set(doorX, 1.2, -depth / 2 - 1.5)
    dock.castShadow = true
    group.add(dock)

    // Safety stripe
    const stripeGeo = new THREE.BoxGeometry(doorWidth, 0.05, 0.2)
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 })
    const stripe = new THREE.Mesh(stripeGeo, stripeMat)
    stripe.position.set(doorX, 1.42, -depth / 2 - 2.5)
    group.add(stripe)
  }

  // Windows
  const windowHeight = 1.0
  const windowWidth = 2.5
  const numWindows = Math.max(1, Math.floor(depth / 5))
  const windowGeo = new THREE.BoxGeometry(0.08, windowHeight, windowWidth)
  const windowMat = new THREE.MeshStandardMaterial({ color: 0xa8d8ea, metalness: 0.95, roughness: 0.05, transparent: true, opacity: 0.6 })
  for (let i = 0; i < numWindows; i++) {
    const winL = new THREE.Mesh(windowGeo, windowMat)
    winL.position.set(-width / 2 - 0.04, height * 0.75, -depth / 2 + depth / (numWindows + 1) * (i + 1))
    group.add(winL)
    const winR = new THREE.Mesh(windowGeo, windowMat)
    winR.position.set(width / 2 + 0.04, height * 0.75, -depth / 2 + depth / (numWindows + 1) * (i + 1))
    group.add(winR)
  }

  // Roof vents
  const numVents = Math.max(1, Math.floor(width / 6))
  for (let i = 0; i < numVents; i++) {
    const ventGeo = new THREE.BoxGeometry(1.0, 0.8, 1.0)
    const ventMat = new THREE.MeshStandardMaterial({ color: 0x5a5a5a, metalness: 0.4, roughness: 0.8 })
    const vent = new THREE.Mesh(ventGeo, ventMat)
    vent.position.set(-width / 2 + width / (numVents + 1) * (i + 1), height + 0.8, 0)
    vent.castShadow = true
    group.add(vent)
  }

  // Apron
  const apronGeo = new THREE.PlaneGeometry(width + 4, depth + 4)
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x6b6b6b, roughness: 0.98 })
  const apron = new THREE.Mesh(apronGeo, apronMat)
  apron.rotation.x = -Math.PI / 2
  apron.position.set(0, 0.005, 0)
  apron.receiveShadow = true
  group.add(apron)

  // Parking lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffff00 })
  for (let i = 0; i < numDoors; i++) {
    const doorX = - (numDoors - 1) * doorWidth / 2 + (i * doorWidth)
    const leftLineGeo = new THREE.PlaneGeometry(0.15, 4)
    const leftLine = new THREE.Mesh(leftLineGeo, lineMat)
    leftLine.rotation.x = -Math.PI / 2
    leftLine.position.set(doorX - doorWidth / 2, 0.015, -depth / 2 - 4)
    group.add(leftLine)
    const rightLine = new THREE.Mesh(leftLineGeo, lineMat)
    rightLine.rotation.x = -Math.PI / 2
    rightLine.position.set(doorX + doorWidth / 2, 0.015, -depth / 2 - 4)
    group.add(rightLine)
  }

  // Signage and label
  const signWidth = width * 0.5
  const signGeo = new THREE.BoxGeometry(signWidth, 1.2, 0.12)
  const signMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.2, roughness: 0.7 })
  const sign = new THREE.Mesh(signGeo, signMat)
  sign.position.set(0, height - 1.0, -depth / 2 - 0.2)
  group.add(sign)

  const labelSprite = createTextSprite(`🏭 ${label ?? 'Warehouse'}`, { color: '#ffffff', fontSize: 48, scale: 0.01 })
  labelSprite.position.set(0, height + 2.0, 0)
  group.add(labelSprite)

  const loadSprite = createTextSprite(`${loadPercentage.toFixed(0)}% (${currentLoad}/${capacity} ${unitLabel})`, {
    fontSize: 38,
    scale: 0.009,
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: loadColor.getStyle(),
  })
  loadSprite.position.set(0, dimensions[1] + 5.5, 0)
  loadSprite.visible = false
  group.add(loadSprite)

  const ledPanel = new THREE.Group()
  ledPanel.position.set(dimensions[0] / 2 + 0.2, dimensions[1] / 3, 0)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2, dimensions[2] * 0.3), new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.8, roughness: 0.2 }))
  frame.castShadow = true
  ledPanel.add(frame)
  const displayMaterial = new THREE.MeshStandardMaterial({ color: loadColor, emissive: loadColor, emissiveIntensity: 0.7 })
  const display = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.8, dimensions[2] * 0.28), displayMaterial)
  display.position.set(0.06, 0, 0)
  ledPanel.add(display)
  const progressMaterial = new THREE.MeshStandardMaterial({ color: '#00FF00', emissive: '#00FF00', emissiveIntensity: 0.9 })
  const progressHeight = 1.8 * (loadPercentage / 100)
  const progress = new THREE.Mesh(new THREE.BoxGeometry(0.04, progressHeight, dimensions[2] * 0.25), progressMaterial)
  progress.position.set(0.08, -0.9 + progressHeight / 2, 0)
  ledPanel.add(progress)
  group.add(ledPanel)

  const setHover = (hovered: boolean) => {
    shellMaterial.color.set(hovered ? '#D4D4D4' : '#B0B0B0')
    loadSprite.visible = hovered
  }

  return {
    object: group,
    onHover: setHover,
  }
}

export default createWarehouseModel
