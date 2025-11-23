import * as THREE from 'three'
import CraneColorMap from './cranes/DiamondPlate006A_1K-JPG_Color.jpg'
import CraneNormalMap from './cranes/DiamondPlate006A_1K-JPG_NormalGL.jpg'

// ============================================================================
// TYPES
// ============================================================================

type AnyResource = any

// ============================================================================
// MATERIAL HELPERS
// ============================================================================

/**
 * Create simple colored material
 */
const createSimpleMaterial = (color: number, metalness = 0.5, roughness = 0.45) => {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness })
}

/**
 * Create crane material with textures (simplified to 2 maps)
 */
const createCraneMaterial = (colorTint = 0xffc107) => {
  const loader = new THREE.TextureLoader()
  const colorMap = loader.load(CraneColorMap)
  const normalMap = loader.load(CraneNormalMap)

    ;[colorMap, normalMap].forEach(tex => {
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(2, 2)
    })

  return new THREE.MeshStandardMaterial({
    map: colorMap,
    normalMap: normalMap,
    color: new THREE.Color(colorTint),
    roughness: 0.4,
    metalness: 0.8,
  })
}

// ============================================================================
// TRUCK MODEL (Simplified)
// ============================================================================

const createTruckPlaceholder = (resource: AnyResource): THREE.Group => {
  const g = new THREE.Group()
  const bodyColor = resource.color ? parseInt(String(resource.color).replace('#', ''), 16) : 0xcc0000

  // Chassis
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.3, 7),
    createSimpleMaterial(0x111214, 0.8, 0.7)
  )
  chassis.position.set(0, 0.6, 0)
  chassis.castShadow = true
  g.add(chassis)

  // Cabin
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.8, 2.8),
    createSimpleMaterial(bodyColor, 0.6, 0.3)
  )
  cabin.position.set(0, 1.6, 2.3)
  cabin.castShadow = true
  g.add(cabin)

  // Windshield
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.4, 0.1),
    new THREE.MeshPhysicalMaterial({
      color: 0x88ccff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.1,
      transmission: 0.9,
    })
  )
  windshield.position.set(0, 2.2, 3.65)
  windshield.rotation.x = -0.15
  g.add(windshield)

  // Cargo box
  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 2.5, 4.5),
    createSimpleMaterial(0x2a5a9a, 0.2, 0.6)
  )
  cargo.position.set(0, 2.25, -1.5)
  cargo.castShadow = true
  g.add(cargo)

  // Simplified wheels (4 cylinders)
  const wheelPositions = [
    { x: -1.3, y: 0.6, z: 3.2 },
    { x: 1.3, y: 0.6, z: 3.2 },
    { x: -1.3, y: 0.6, z: -2.2 },
    { x: 1.3, y: 0.6, z: -2.2 },
  ]

  wheelPositions.forEach(pos => {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 0.4, 16),
      createSimpleMaterial(0x101010, 0.05, 0.95)
    )
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(pos.x, pos.y, pos.z)
    wheel.castShadow = true
    g.add(wheel)
  })

  g.userData = { kind: 'truck', resourceId: resource.id }
  return g
}

// ============================================================================
// CRANE MODEL (Simplified)
// ============================================================================

const createCranePlaceholder = (resource: AnyResource): THREE.Group => {
  const towerHeight = 12
  const jibLength = 18
  const counterJibLength = 6

  const group = new THREE.Group()
  const postMat = createCraneMaterial(0xffc107)

  // Tower - 4 corner posts
  const postThickness = 0.25
  const half = 0.9

  for (const x of [-half, half]) {
    for (const z of [-half, half]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(postThickness, towerHeight, postThickness),
        postMat
      )
      post.position.set(x, towerHeight / 2, z)
      post.castShadow = true
      group.add(post)
    }
  }

  // Cross braces (simplified)
  const braceCount = 3
  for (let i = 0; i < braceCount; i++) {
    const y = (i / braceCount) * towerHeight + 1
    const brace = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, half * 2 + 0.1),
      createSimpleMaterial(0xffb300, 0.7, 0.35)
    )
    brace.position.set(0, y, 0)
    brace.rotation.x = Math.PI / 2
    group.add(brace)
  }

  // Cabin
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.8, 1.2),
    createSimpleMaterial(0x2b2b2b, 0.3, 0.4)
  )
  cabin.position.set(-1.0, towerHeight + 0.8, 0)
  cabin.castShadow = true
  group.add(cabin)

  // Main jib
  const jibY = towerHeight + 0.8
  const mainBeam = new THREE.Mesh(
    new THREE.BoxGeometry(jibLength, 0.18, 0.28),
    postMat
  )
  mainBeam.position.set(jibLength / 2 - 0.5, jibY, 0)
  mainBeam.castShadow = true
  group.add(mainBeam)

  // Counter-jib
  const counterBeam = new THREE.Mesh(
    new THREE.BoxGeometry(counterJibLength, 0.16, 0.28),
    createSimpleMaterial(0x999999, 0.7, 0.4)
  )
  counterBeam.position.set(-counterJibLength / 2 + 0.5, jibY, 0)
  counterBeam.castShadow = true
  group.add(counterBeam)

  // Counter weight
  const counterWeight = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.8, 1.0),
    createSimpleMaterial(0x666666, 0.5, 0.5)
  )
  counterWeight.position.set(-counterJibLength + 0.2, jibY - 0.25, 0)
  counterWeight.castShadow = true
  group.add(counterWeight)

  // Trolley
  const trolley = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.4, 0.6),
    createSimpleMaterial(0x2f2f2f, 0.3, 0.4)
  )
  const trolleyX = jibLength / 3
  trolley.position.set(trolleyX, jibY - 0.25, 0)
  trolley.castShadow = true
  group.add(trolley)

  // Cable and hook
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8),
    createSimpleMaterial(0x222222, 0.1, 0.2)
  )
  cable.position.set(trolleyX, jibY - 1.6, 0)
  cable.castShadow = true
  group.add(cable)

  const hook = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.6, 0.22),
    createSimpleMaterial(0x111111, 0.2, 0.3)
  )
  hook.position.set(trolleyX, jibY - 3.0, 0)
  group.add(hook)

  group.userData = { kind: 'large-crane', resourceId: resource.id }
  group.scale.multiplyScalar(2.5)
  return group
}

// ============================================================================
// MAIN FACTORY
// ============================================================================

const createResourcePlaceholder = (resource: AnyResource): THREE.Group => {
  const type = ((resource.type ?? resource.typeCode ?? resource.kind) ?? '').toString().toLowerCase()

  if (type.includes('truck')) return createTruckPlaceholder(resource)
  if (type.includes('crane')) return createCranePlaceholder(resource)

  // Fallback: simple marker
  const g = new THREE.Group()
  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 1.0, 8),
    createSimpleMaterial(0xffcc00, 0.4, 0.6)
  )
  marker.position.y = 0.5
  g.add(marker)
  g.userData = { kind: 'marker', resourceId: resource.id }
  return g
}

export default createResourcePlaceholder
export { createTruckPlaceholder, createCranePlaceholder }
