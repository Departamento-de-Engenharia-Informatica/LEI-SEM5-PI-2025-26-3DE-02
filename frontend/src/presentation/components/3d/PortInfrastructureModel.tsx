/**
 * PortInfrastructureModel - Modelo 3D do porto com plataforma central elevada
 */

import * as THREE from 'three'
// Asphalt texture maps (will be bundled by Vite)
import AsphaltColorMap from './asphalt/Asphalt031_1K-JPG_Color.jpg'
import AsphaltRoughnessMap from './asphalt/Asphalt031_1K-JPG_Roughness.jpg'
import AsphaltNormalMap from './asphalt/Asphalt031_1K-JPG_NormalGL.jpg'

export type RectFootprint = { cx: number; cz: number; halfWidth: number; halfDepth: number }
export type PortInfrastructureInstance = {
  object: THREE.Group
  roads?: RectFootprint[]
}

const createPortInfrastructureModel = (): PortInfrastructureInstance => {
  const group = new THREE.Group()

  // === PLATAFORMA CENTRAL ELEVADA (quadrada) ===
  const platformHeight = 3
  const platformSize = 220 // square side length (increased per user request)
  const platformHalf = platformSize / 2

  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(platformSize, platformHeight, platformSize),
    // Procedural concrete-like material for better visual
    (() => {
      const canvas = document.createElement('canvas')
      canvas.width = 1024
      canvas.height = 1024
      const ctx = canvas.getContext('2d')!
      // base
      ctx.fillStyle = '#5b6368'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      // subtle tiles/grid
      ctx.strokeStyle = 'rgba(80,86,90,0.06)'
      ctx.lineWidth = 2
      const tile = 128
      for (let x = 0; x < canvas.width; x += tile) {
        for (let y = 0; y < canvas.height; y += tile) {
          ctx.strokeRect(x + 6, y + 6, tile - 12, tile - 12)
        }
      }
      // noise spots
      for (let i = 0; i < 2000; i++) {
        const x = Math.random() * canvas.width
        const y = Math.random() * canvas.height
        const alpha = Math.random() * 0.05
        ctx.fillStyle = `rgba(0,0,0,${alpha})`
        ctx.fillRect(x, y, Math.random() * 2 + 1, Math.random() * 2 + 1)
      }
      const tex = new THREE.CanvasTexture(canvas)
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(platformSize / 50, platformSize / 50)
      return new THREE.MeshStandardMaterial({ map: tex, metalness: 0.15, roughness: 0.85 })
    })()
  )
  platform.position.y = platformHeight / 2
  platform.castShadow = true
  platform.receiveShadow = true
  group.add(platform)

  // Topo da plataforma (superfície onde ficam os storage areas)
  const platformTop = new THREE.Mesh(
    new THREE.PlaneGeometry(platformSize, platformSize),
    new THREE.MeshStandardMaterial({
      color: '#707B7C',
      metalness: 0.2,
      roughness: 0.8,
    })
  )
  platformTop.rotation.x = -Math.PI / 2
  platformTop.position.y = platformHeight + 0.01
  platformTop.receiveShadow = true
  group.add(platformTop)

  // Subtle painted lane markings (low-contrast) instead of yellow grid
  const laneMaterial = new THREE.MeshStandardMaterial({ color: '#E6E6E6', metalness: 0.05, roughness: 0.9 })
  const laneWidth = platformSize * 0.02
  const laneLength = platformSize * 0.9
  const lane = new THREE.Mesh(new THREE.BoxGeometry(laneLength, 0.02, laneWidth), laneMaterial)
  lane.position.set(0, platformHeight + 0.02, 0)
  lane.rotation.y = 0
  lane.receiveShadow = true
  group.add(lane)

  // basic curb dimensions (declared early so road sizing can account for them)
  const curbHeight = 0.3
  const curbThickness = 2

  // Create additional perpendicular roads across the platform
  // We'll generate a central main lane plus several perpendicular crossing lanes
  const roads: RectFootprint[] = []

  // Load asphalt textures once
  const asphaltLoader = new THREE.TextureLoader()
  const baseAsphaltColor = asphaltLoader.load(AsphaltColorMap, () => console.log('[PortInfra] Asphalt color loaded'))
  const baseAsphaltRoughness = asphaltLoader.load(AsphaltRoughnessMap)
  const baseAsphaltNormal = asphaltLoader.load(AsphaltNormalMap)
  baseAsphaltColor.wrapS = baseAsphaltColor.wrapT = THREE.RepeatWrapping
  baseAsphaltRoughness.wrapS = baseAsphaltRoughness.wrapT = THREE.RepeatWrapping
  baseAsphaltNormal.wrapS = baseAsphaltNormal.wrapT = THREE.RepeatWrapping
  baseAsphaltColor.colorSpace = THREE.SRGBColorSpace

  const makeAsphaltMaterial = (width: number, depth: number) => {
    // Clone textures to allow independent repeat scaling per road
    const colorMap = baseAsphaltColor.clone(); colorMap.repeat.set(Math.max(1, width / 80), Math.max(1, depth / 20)); colorMap.needsUpdate = true
    const roughnessMap = baseAsphaltRoughness.clone(); roughnessMap.repeat.copy(colorMap.repeat); roughnessMap.needsUpdate = true
    const normalMap = baseAsphaltNormal.clone(); normalMap.repeat.copy(colorMap.repeat); normalMap.needsUpdate = true
    return new THREE.MeshStandardMaterial({
      color: '#ffffff', // let texture define color
      map: colorMap,
      roughnessMap,
      normalMap,
      metalness: 0.05,
      roughness: 0.95,
    })
  }

  const mainRoadWidth = platformSize * 0.08
  const perpRoadWidth = platformSize * 0.06

  // keep roads strictly inside the platform by using an innerSize (accounting for curbs)
  const innerMargin = 2
  const innerSize = Math.max(10, platformSize - (curbThickness + innerMargin) * 2)

  // central longitudinal road (asphalt strip inside platform bounds)
  const mainRoadMat = makeAsphaltMaterial(innerSize, mainRoadWidth)
  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(innerSize, 0.04, mainRoadWidth), mainRoadMat)
  mainRoad.position.set(0, platformHeight + 0.03, 0)
  mainRoad.receiveShadow = true
  group.add(mainRoad)
  roads.push({ cx: 0, cz: 0, halfWidth: innerSize / 2, halfDepth: mainRoadWidth / 2 })

  // add several perpendicular roads across the main axis, each fully inside platform bounds
  const perpCount = 3
  for (let i = 0; i < perpCount; i++) {
    const offset = -platformHalf + (i + 1) * (platformSize / (perpCount + 1))
    const maxOffset = (innerSize / 2) - 4
    const clampedOffset = Math.max(-maxOffset, Math.min(maxOffset, offset))
    const perpMat = makeAsphaltMaterial(innerSize, perpRoadWidth)
    const perp = new THREE.Mesh(new THREE.BoxGeometry(innerSize, 0.04, perpRoadWidth), perpMat)
    perp.rotation.y = Math.PI / 2
    perp.position.set(clampedOffset, platformHeight + 0.03, 0)
    perp.receiveShadow = true
    group.add(perp)
    roads.push({ cx: clampedOffset, cz: 0, halfWidth: perpRoadWidth / 2, halfDepth: innerSize / 2 })
  }

  // Add middle white dashed lines to each road (centerline markings)
  const dashMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.6 })
  for (const r of roads) {
    const isLongX = r.halfWidth > r.halfDepth
    const length = isLongX ? r.halfWidth * 2 : r.halfDepth * 2
    const dashLength = Math.max(1, length * 0.04)
    const dashGap = dashLength * 1.5
    const count = Math.max(1, Math.floor(length / (dashLength + dashGap)))
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * (dashLength + dashGap)
      const dashGeo = isLongX
        ? new THREE.BoxGeometry(dashLength, 0.02, Math.max(0.2, r.halfDepth * 0.2))
        : new THREE.BoxGeometry(Math.max(0.2, r.halfWidth * 0.2), 0.02, dashLength)
      const dash = new THREE.Mesh(dashGeo, dashMat)
      dash.position.set(r.cx + (isLongX ? offset : 0), platformHeight + 0.05, r.cz + (isLongX ? 0 : offset))
      dash.receiveShadow = true
      group.add(dash)
    }
  }

  // Add a subtle raised curb/rebordo around the platform for definition
  const curbMat = new THREE.MeshStandardMaterial({ color: '#4b5155', metalness: 0.05, roughness: 0.8 })
  // front/back curbs
  const curbFront = new THREE.Mesh(new THREE.BoxGeometry(platformSize + curbThickness * 2, curbHeight, curbThickness), curbMat)
  curbFront.position.set(0, platformHeight + curbHeight / 2, -platformHalf - curbThickness / 2)
  group.add(curbFront)
  const curbBack = curbFront.clone()
  curbBack.position.set(0, platformHeight + curbHeight / 2, platformHalf + curbThickness / 2)
  group.add(curbBack)
  // left/right curbs
  const curbSide = new THREE.Mesh(new THREE.BoxGeometry(curbThickness, curbHeight, platformSize + curbThickness * 2), curbMat)
  curbSide.position.set(-platformHalf - curbThickness / 2, platformHeight + curbHeight / 2, 0)
  group.add(curbSide)
  const curbSide2 = curbSide.clone()
  curbSide2.position.set(platformHalf + curbThickness / 2, platformHeight + curbHeight / 2, 0)
  group.add(curbSide2)

  // Bollards along the edge (spaced) for visual detail
  const bollardMat = new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.8, roughness: 0.25 })
  const bollardSpacing = 12
  for (let x = -platformHalf + 6; x <= platformHalf - 6; x += bollardSpacing) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.2, 12), bollardMat)
    bollard.position.set(x, platformHeight + 1.1, -platformHalf - curbThickness)
    bollard.castShadow = true
    group.add(bollard)
  }
  for (let x = -platformHalf + 6; x <= platformHalf - 6; x += bollardSpacing) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.2, 12), bollardMat)
    bollard.position.set(x, platformHeight + 1.1, platformHalf + curbThickness)
    bollard.castShadow = true
    group.add(bollard)
  }
  for (let z = -platformHalf + 6; z <= platformHalf - 6; z += bollardSpacing) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.2, 12), bollardMat)
    bollard.position.set(-platformHalf - curbThickness, platformHeight + 1.1, z)
    bollard.castShadow = true
    group.add(bollard)
  }
  for (let z = -platformHalf + 6; z <= platformHalf - 6; z += bollardSpacing) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.2, 12), bollardMat)
    bollard.position.set(platformHalf + curbThickness, platformHeight + 1.1, z)
    bollard.castShadow = true
    group.add(bollard)
  }

  // Corner lighting posts (decorative)
  const postMat = new THREE.MeshStandardMaterial({ color: '#2f3336', metalness: 0.6, roughness: 0.4 })
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#FFFFCC', emissive: '#FFFFCC', emissiveIntensity: 0.6 })
  const cornerOffsets = [
    [platformHalf + curbThickness, platformHalf + curbThickness],
    [-platformHalf - curbThickness, platformHalf + curbThickness],
    [-platformHalf - curbThickness, -platformHalf - curbThickness],
    [platformHalf + curbThickness, -platformHalf - curbThickness],
  ]
  cornerOffsets.forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), postMat)
    post.position.set(cx, platformHeight + 2, cz)
    group.add(post)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), bulbMat)
    bulb.position.set(cx, platformHeight + 4.1, cz)
    group.add(bulb)
  })

  // === CHÃO AO REDOR (nível do mar) ===
  const seaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({
      color: '#34495E',
      metalness: 0.1,
      roughness: 0.9,
    })
  )
  seaFloor.rotation.x = -Math.PI / 2
  seaFloor.position.y = -0.1
  seaFloor.receiveShadow = true
  group.add(seaFloor)

  return { object: group, roads }
}

export default createPortInfrastructureModel
