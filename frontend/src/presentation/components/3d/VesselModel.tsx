/**
 * Componente VesselModel - Modelo 3D de um navio
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'
import { Material3DConfig } from '@/types/visualization'
// Import red paint texture assets (will later be relocated to public/textures/vessels)
import RedColorMap from './red_paint_directory/PaintedMetal004_1K-JPG_Color.jpg'
import RedRoughnessMap from './red_paint_directory/PaintedMetal004_1K-JPG_Roughness.jpg'
import RedMetalnessMap from './red_paint_directory/PaintedMetal004_1K-JPG_Metalness.jpg'
import RedNormalMap from './red_paint_directory/PaintedMetal004_1K-JPG_NormalGL.jpg'
// Displacement & opacity maps exist but are not used for this standard material currently
// import RedDisplacementMap from './red_paint_directory/PaintedMetal004_1K-JPG_Displacement.jpg'
// import RedOpacityMap from './red_paint_directory/PaintedMetal004_1K-JPG_Opacity.jpg'

interface VesselModelProps extends Model3DProps {
  type?: 'cargo' | 'container' | 'tanker' | 'passenger'
  isDockedAt?: string
  elementMaterial?: Material3DConfig // optional backend-provided material config
}

export interface VesselModelInstance {
  object: THREE.Group
  onHover?: (hovered: boolean) => void
  update?: (elapsed: number) => void
}

const vesselColors: Record<string, string> = {
  cargo: '#4169E1',
  container: '#DC143C',
  tanker: '#228B22',
  passenger: '#FFD700',
}

// Palette for container stacks (restored)
const containerPalette = ['#E53935', '#1E88E5', '#43A047', '#FB8C00', '#8E24AA']

// Cache for texture sets keyed by colorMap path
const textureCache: Record<string, {
  color?: THREE.Texture
  roughness?: THREE.Texture
  metalness?: THREE.Texture
  normal?: THREE.Texture
}> = {}

const textureLoader = new THREE.TextureLoader()

const loadMaterialTextures = (material?: Material3DConfig) => {
  // Always use local red paint textures for now (until assets are moved to public/textures/vessels)
  // Backend config will be used once textures are properly served from public folder
  const colorMapPath = 'local:redpaint'
  
  if (textureCache[colorMapPath]) return textureCache[colorMapPath]

  console.log('[VesselModel] Loading local red paint textures (bundled assets)')
  
  // Load bundled texture assets via import
  const colorTex = textureLoader.load(RedColorMap, 
    () => console.log('[VesselModel] Color map loaded successfully'),
    undefined,
    (err) => console.error('[VesselModel] Failed to load color map:', err)
  )
  const roughnessTex = textureLoader.load(RedRoughnessMap,
    () => console.log('[VesselModel] Roughness map loaded successfully'),
    undefined,
    (err) => console.error('[VesselModel] Failed to load roughness map:', err)
  )
  const metalnessTex = textureLoader.load(RedMetalnessMap,
    () => console.log('[VesselModel] Metalness map loaded successfully'),
    undefined,
    (err) => console.error('[VesselModel] Failed to load metalness map:', err)
  )
  const normalTex = textureLoader.load(RedNormalMap,
    () => console.log('[VesselModel] Normal map loaded successfully'),
    undefined,
    (err) => console.error('[VesselModel] Failed to load normal map:', err)
  )

  // Apply color space & wrapping
  colorTex.colorSpace = THREE.SRGBColorSpace
  colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping
  
  ;[roughnessTex, metalnessTex, normalTex].forEach(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
  })

  textureCache[colorMapPath] = { color: colorTex, roughness: roughnessTex, metalness: metalnessTex, normal: normalTex }
  return textureCache[colorMapPath]
}

const createVesselModel = ({ position, dimensions, color, label, type = 'cargo', isDockedAt, elementMaterial }: VesselModelProps): VesselModelInstance => {
  const group = new THREE.Group()
  group.position.set(position[0], position[1], position[2])

  const fallbackColor = '#4169E1'
  const hullColorInput = vesselColors[type] ?? color ?? fallbackColor
  const hullColor = new THREE.Color(hullColorInput as any)
  const hoverColor = new THREE.Color('#FFFF00')
  const hullMaterials: THREE.MeshStandardMaterial[] = []

  // Load texture set (red paint or backend provided)
  const texSet = loadMaterialTextures(elementMaterial)

  const baseRoughness = elementMaterial?.roughness ?? 0.5
  const baseMetalness = elementMaterial?.metalness ?? 0.3

  const createHullMaterial = () => {
    // Use white/light gray as base color so texture shows through properly
    // The texture's own colors will define the final appearance
    const material = new THREE.MeshStandardMaterial({
      color: '#ffffff', // White base lets texture colors show through
      metalness: baseMetalness,
      roughness: baseRoughness,
      map: texSet.color,
      roughnessMap: texSet.roughness,
      metalnessMap: texSet.metalness,
      normalMap: texSet.normal,
    })
    hullMaterials.push(material)
    console.log('[VesselModel] Created hull material with textures:', {
      hasColorMap: !!texSet.color,
      hasRoughnessMap: !!texSet.roughness,
      hasMetalnessMap: !!texSet.metalness,
      hasNormalMap: !!texSet.normal,
    })
    return material
  }

  // Casco principal mais realista com forma de navio
  const hullGeometry = new THREE.BoxGeometry(dimensions[0], dimensions[1] * 0.5, dimensions[2])
  const hull = new THREE.Mesh(hullGeometry, createHullMaterial())
  hull.position.set(0, dimensions[1] * 0.1, 0)
  hull.castShadow = true
  hull.receiveShadow = true
  group.add(hull)

  // Lower hull (waterline) uses same texture set
  const waterlineGeometry = new THREE.BoxGeometry(dimensions[0] * 0.98, dimensions[1] * 0.25, dimensions[2] * 0.98)
  const lowerHull = new THREE.Mesh(
    waterlineGeometry,
    new THREE.MeshStandardMaterial({
      color: '#ffffff', // White base to show texture colors properly
      metalness: baseMetalness * 0.8,
      roughness: Math.min(1, baseRoughness + 0.1),
      map: texSet.color,
      roughnessMap: texSet.roughness,
      metalnessMap: texSet.metalness,
      normalMap: texSet.normal,
    })
  )
  lowerHull.position.set(0, -dimensions[1] * 0.15, 0)
  lowerHull.castShadow = true
  group.add(lowerHull)
  
  // Faixas laterais (plating lines)
  for (let i = 0; i < 3; i++) {
    const lineGeometry = new THREE.BoxGeometry(dimensions[0] * 0.99, 0.05, dimensions[2] * 0.99)
    const line = new THREE.Mesh(lineGeometry, new THREE.MeshStandardMaterial({ color: '#2C2C2C', metalness: 0.8, roughness: 0.3 }))
    line.position.set(0, dimensions[1] * 0.1 + (i - 1) * dimensions[1] * 0.15, 0)
    group.add(line)
  }

  const prow = new THREE.Mesh(new THREE.ConeGeometry(dimensions[1] * 0.35, 3, 6), createHullMaterial())
  prow.position.set(dimensions[0] / 2 + 1.5, -dimensions[1] * 0.2, 0)
  prow.rotation.z = Math.PI / 2
  prow.castShadow = true
  group.add(prow)

  // Replace bulbusBow definition later in file with textured material
  const bulbusBow = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 12), new THREE.MeshStandardMaterial({ color: '#8B0000', metalness: 0.4, roughness: 0.6 }))
  bulbusBow.position.set(dimensions[0] / 2 + 2.5, -dimensions[1] * 0.5, 0)
  bulbusBow.castShadow = true
  group.add(bulbusBow)

  const deck = new THREE.Mesh(new THREE.BoxGeometry(dimensions[0] * 0.95, 0.2, dimensions[2] * 0.95), new THREE.MeshStandardMaterial({
    color: '#7A7A7A',
    metalness: 0.45,
    roughness: 0.55,
  }))
  deck.position.set(0, dimensions[1] * 0.1, 0)
  deck.castShadow = true
  group.add(deck)

  const superStructure = new THREE.Group()
  superStructure.position.set(-dimensions[0] * 0.35, dimensions[1] * 0.35, 0)

  // Nível 1 - Accommodation deck
  const level1Height = dimensions[1] * 0.8
  const level1 = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0] * 0.25, level1Height, dimensions[2] * 0.65),
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      metalness: 0.3,
      roughness: 0.5,
    })
  )
  level1.position.set(0, level1Height / 2, 0)
  level1.castShadow = true
  superStructure.add(level1)

  // Nível 2 - Officer deck
  const level2Height = dimensions[1] * 0.6
  const level2 = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0] * 0.22, level2Height, dimensions[2] * 0.6),
    new THREE.MeshStandardMaterial({
      color: '#F5F5F5',
      metalness: 0.35,
      roughness: 0.45,
    })
  )
  level2.position.set(0, level1Height + level2Height / 2, 0)
  level2.castShadow = true
  superStructure.add(level2)

  // Bridge (ponte de comando) - estrutura mais alta e destacada
  const bridgeHeight = dimensions[1] * 0.5
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0] * 0.2, bridgeHeight, dimensions[2] * 0.58),
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      metalness: 0.4,
      roughness: 0.4,
    })
  )
  bridge.position.set(0, level1Height + level2Height + bridgeHeight / 2, 0)
  bridge.castShadow = true
  superStructure.add(bridge)
  
  // Navigation deck (topo da ponte)
  const navDeck = new THREE.Mesh(
    new THREE.BoxGeometry(dimensions[0] * 0.18, dimensions[1] * 0.3, dimensions[2] * 0.55),
    new THREE.MeshStandardMaterial({ color: '#E8E8E8', metalness: 0.45, roughness: 0.35 })
  )
  navDeck.position.set(0, level1Height + level2Height + bridgeHeight + dimensions[1] * 0.15, 0)
  navDeck.castShadow = true
  superStructure.add(navDeck)

  // Janelas do bridge (3 fileiras × 6 colunas)
  const windowMaterial = new THREE.MeshStandardMaterial({
    color: '#1E3A5F',
    transparent: true,
    opacity: 0.7,
    metalness: 0.95,
    roughness: 0.05,
    emissive: '#0A1F3D',
    emissiveIntensity: 0.2
  })
  
  const windowWidth = dimensions[0] * 0.015
  const windowHeight = dimensions[1] * 0.12
  const windowDepth = dimensions[2] * 0.03
  
  // Janelas frontais do bridge
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const window = new THREE.Mesh(
        new THREE.BoxGeometry(windowWidth, windowHeight, windowDepth),
        windowMaterial
      )
      const xPos = dimensions[0] * 0.11
      const yPos = dimensions[1] * 0.35 + dimensions[1] * 1.5 + row * dimensions[1] * 0.22
      const zPos = (col - 2.5) * dimensions[2] * 0.09
      window.position.set(xPos, yPos, zPos)
      superStructure.add(window)
    }
  }
  
  // Janelas laterais nos decks inferiores
  for (let side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const sideWindow = new THREE.Mesh(
        new THREE.BoxGeometry(windowDepth, windowHeight * 0.8, windowWidth),
        windowMaterial
      )
      sideWindow.position.set(
        0,
        dimensions[1] * 0.5 + i * dimensions[1] * 0.15,
        side * dimensions[2] * 0.33
      )
      superStructure.add(sideWindow)
    }
  }

  group.add(superStructure)

  const funnelGroup = new THREE.Group()
  funnelGroup.position.set(-dimensions[0] / 3, dimensions[1] * 0.2 + 5.5, dimensions[2] * 0.2)
  // Replace funnelBase definition later in file with textured material
  const funnelTop = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1, 0.4, 12), new THREE.MeshStandardMaterial({
    color: '#1A1A1A',
    metalness: 0.9,
    roughness: 0.25,
  }))
  funnelTop.position.set(0, 1.8, 0)
  funnelTop.castShadow = true
  funnelGroup.add(funnelTop)
  const funnelBand = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.5, 12), new THREE.MeshStandardMaterial({
    color: '#FFC107',
    metalness: 0.8,
    roughness: 0.25,
  }))
  funnelBand.position.set(0, 0.5, 0)
  funnelGroup.add(funnelBand)
  group.add(funnelGroup)

  const mastGroup = new THREE.Group()
  mastGroup.position.set(-dimensions[0] / 3, dimensions[1] * 0.2 + 5.8, -dimensions[2] * 0.2)
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6, 8), new THREE.MeshStandardMaterial({
    color: '#A0A0A0',
    metalness: 0.75,
    roughness: 0.25,
  }))
  mastPole.castShadow = true
  mastGroup.add(mastPole)
  const radar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 1.2), new THREE.MeshStandardMaterial({
    color: '#C0C0C0',
    metalness: 0.85,
    roughness: 0.2,
  }))
  radar.position.set(0, 3.5, 0)
  mastGroup.add(radar)
  group.add(mastGroup)

  if (type === 'cargo' || type === 'container') {
    const craneGroup = new THREE.Group()
    craneGroup.position.set(dimensions[0] / 4, dimensions[1] * 0.2, 0)
    const craneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 6, 8), new THREE.MeshStandardMaterial({
      color: '#D4A574',
      metalness: 0.7,
      roughness: 0.35,
    }))
    craneBase.castShadow = true
    craneGroup.add(craneBase)
    const craneArm = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 0.3), new THREE.MeshStandardMaterial({
      color: '#C85A17',
      metalness: 0.65,
      roughness: 0.4,
    }))
    craneArm.position.set(2, 2.5, 0)
    craneArm.rotation.z = -Math.PI / 6
    craneArm.castShadow = true
    craneGroup.add(craneArm)
    group.add(craneGroup)
  }

  if (type === 'container') {
    const containerGroup = new THREE.Group()
    containerGroup.position.set(dimensions[0] * 0.15, dimensions[1] * 0.2, 0)
    for (let row = 0; row < 4; row += 1) {
      const rowGroup = new THREE.Group()
      for (const col of [-1.5, -0.5, 0.5, 1.5]) {
        const colorIdx = (row * 4 + (col + 2)) % containerPalette.length
        const containerMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 2, dimensions[2] * 0.5),
          new THREE.MeshStandardMaterial({
            color: containerPalette[colorIdx],
            metalness: 0.5,
            roughness: 0.55,
          })
        )
        containerMesh.position.set(col * 2, 0.6 + row * 2.2, 0)
        containerMesh.castShadow = true
        rowGroup.add(containerMesh)
      }
      containerGroup.add(rowGroup)
    }
    group.add(containerGroup)
  }

  if (type === 'tanker') {
    const tanksGroup = new THREE.Group()
    tanksGroup.position.set(dimensions[0] * 0.1, dimensions[1] * 0.3, 0)
    ;[-2, 0, 2].forEach((x, idx) => {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(dimensions[2] * 0.35, dimensions[2] * 0.35, dimensions[0] * 0.4, 16),
        new THREE.MeshStandardMaterial({ color: '#2E7D32', metalness: 0.8, roughness: 0.2 })
      )
      tank.position.set(x, 0, 0)
      tank.rotation.z = Math.PI / 2
      tank.castShadow = true
      tanksGroup.add(tank)
    })
    group.add(tanksGroup)
  }

  ;[-1, 1].forEach((side, idx) => {
    const lifeboatGroup = new THREE.Group()
    lifeboatGroup.position.set(-dimensions[0] / 4, dimensions[1] * 0.2 + 1, (side * dimensions[2]) / 2)
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.5, 8, 12), new THREE.MeshStandardMaterial({
      color: '#D32F2F',
      metalness: 0.3,
      roughness: 0.65,
    }))
    boat.castShadow = true
    lifeboatGroup.add(boat)
    group.add(lifeboatGroup)
  })

  if (label) {
    const labelSprite = createTextSprite(label, { fontSize: 56, scale: 0.012 })
    labelSprite.position.set(0, dimensions[1] + 8, 0)
    group.add(labelSprite)
  }

  const statusSprite = createTextSprite(isDockedAt ? `Docked at: ${isDockedAt}` : 'Anchored', {
    fontSize: 40,
    scale: 0.01,
    backgroundColor: 'rgba(0,0,0,0.65)',
    color: isDockedAt ? '#4CAF50' : '#FF9800',
  })
  statusSprite.position.set(0, dimensions[1] + 10, 0)
  statusSprite.visible = false
  group.add(statusSprite)

  const navLightPort = new THREE.PointLight('red', 8, 15)
  navLightPort.position.set(dimensions[0] / 2, dimensions[1] * 0.5, 0)
  group.add(navLightPort)
  const navLightStarboard = new THREE.PointLight('green', 8, 15)
  navLightStarboard.position.set(-dimensions[0] / 2, dimensions[1] * 0.5, 0)
  group.add(navLightStarboard)
  const mastLight = new THREE.PointLight('white', 12, 20)
  mastLight.position.set(0, dimensions[1] + 6, 0)
  group.add(mastLight)

  if (!isDockedAt) {
    const spotLight = new THREE.SpotLight('#FFFFCC', 20, 30, Math.PI / 6, 0.5)
    spotLight.position.set(-dimensions[0] / 3, dimensions[1] * 0.2 + 5, dimensions[2] * 0.3)
    spotLight.castShadow = true
    spotLight.target.position.set(dimensions[0], -5, 0)
    group.add(spotLight)
    group.add(spotLight.target)
  }

  const baseY = position[1]

  // Hover interaction modifies emissive instead of raw color when textures present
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
    if (isDockedAt) {
      group.rotation.z = 0
      group.position.y = baseY
      return
    }
    group.rotation.z = Math.sin(elapsed * 0.5) * 0.05
    group.position.y = baseY + Math.sin(elapsed * 0.8) * 0.3
  }

  return {
    object: group,
    onHover,
    update,
  }
}

export default createVesselModel
