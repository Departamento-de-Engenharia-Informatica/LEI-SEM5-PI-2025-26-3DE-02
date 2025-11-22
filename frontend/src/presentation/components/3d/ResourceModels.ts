import * as THREE from 'three'
// Diamond plate texture maps for crane models (will be bundled by Vite)
import CraneColorMap from './cranes/DiamondPlate006A_1K-JPG_Color.jpg'
import CraneRoughnessMap from './cranes/DiamondPlate006A_1K-JPG_Roughness.jpg'
import CraneNormalMap from './cranes/DiamondPlate006A_1K-JPG_NormalGL.jpg'
import CraneMetalnessMap from './cranes/DiamondPlate006A_1K-JPG_Metalness.jpg'

type AnyResource = any

const createTexturedMaterial = (colorHex: number, roughness = 0.45) => {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = `#${colorHex.toString(16).padStart(6, '0')}`
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'rgba(255,255,255,0.03)'
  for (let i = 0; i < 6; i++) ctx.fillRect(0, i * 8, canvas.width, 2)
  const colorTex = new THREE.CanvasTexture(canvas)

  const rough = document.createElement('canvas')
  rough.width = 64
  rough.height = 64
  const rctx = rough.getContext('2d')!
  const gval = Math.floor(255 * roughness)
  rctx.fillStyle = `rgb(${gval},${gval},${gval})`
  rctx.fillRect(0, 0, rough.width, rough.height)
  const roughTex = new THREE.CanvasTexture(rough)

  return new THREE.MeshStandardMaterial({ map: colorTex, roughnessMap: roughTex, roughness, metalness: 0.5 })
}

// Create realistic crane material using diamond plate textures
const createCraneMaterial = (colorTint?: number) => {
  const textureLoader = new THREE.TextureLoader()

  const colorMap = textureLoader.load(CraneColorMap)
  const roughnessMap = textureLoader.load(CraneRoughnessMap)
  const normalMap = textureLoader.load(CraneNormalMap)
  const metalnessMap = textureLoader.load(CraneMetalnessMap)

  // Set texture wrapping and repeat for better tiling
  ;[colorMap, roughnessMap, normalMap, metalnessMap].forEach(tex => {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(2, 2)
  })

  return new THREE.MeshStandardMaterial({
    map: colorMap,
    roughnessMap: roughnessMap,
    normalMap: normalMap,
    metalnessMap: metalnessMap,
    color: colorTint !== undefined ? new THREE.Color(colorTint) : 0xffc107,
    roughness: 0.4,
    metalness: 0.8,
    normalScale: new THREE.Vector2(0.5, 0.5),
  })
}

export const createTruckPlaceholder = (resource: AnyResource): THREE.Group => {
  const g = new THREE.Group()
  // Use the supplied detailed truck as inspiration; provide scaled-down, well-proportioned parts
  const bodyColor = resource.color ? parseInt(String(resource.color).replace('#', ''), 16) : 0xcc0000
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.7, metalness: 0.8 })
  const cabinMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.3, metalness: 0.6 })
  const cargoMat = createTexturedMaterial(0x2a5a9a, 0.4)
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x88ccff, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1, transmission: 0.9, thickness: 0.5 })
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.95, metalness: 0.05 })
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.25, metalness: 0.95 })

  // chassis base
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 7), chassisMat)
  chassis.position.set(0, 0.6, 0)
  chassis.castShadow = true
  g.add(chassis)

  // cabin lower and top
  const cabinLower = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 2.8), cabinMat)
  cabinLower.position.set(0, 1.6, 2.3)
  cabinLower.castShadow = true
  g.add(cabinLower)

  const cabinTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 2.2), cabinMat)
  cabinTop.position.set(0, 2.9, 2)
  cabinTop.castShadow = true
  g.add(cabinTop)

  // windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.1), glassMat)
  windshield.position.set(0, 2.2, 3.65)
  windshield.rotation.x = -0.15
  g.add(windshield)

  // side windows
  const sideWindowGeom = new THREE.BoxGeometry(0.1, 1.2, 1.5)
  const leftWindow = new THREE.Mesh(sideWindowGeom, glassMat)
  leftWindow.position.set(-1.2, 2.2, 2.5)
  g.add(leftWindow)
  const rightWindow = leftWindow.clone()
  rightWindow.position.set(1.2, 2.2, 2.5)
  g.add(rightWindow)

  // hood and grill
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 1.2), cabinMat)
  hood.position.set(0, 1.2, 4.2)
  hood.castShadow = true
  g.add(hood)

  const grill = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.2), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.6, metalness: 0.9 }))
  grill.position.set(0, 1.2, 4.85)
  g.add(grill)

  // headlights (mesh + small spot lights)
  const headLightMat = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffaa, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.5 })
  const leftHead = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), headLightMat)
  leftHead.position.set(-0.8, 1.2, 4.9)
  g.add(leftHead)
  const rightHead = leftHead.clone()
  rightHead.position.set(0.8, 1.2, 4.9)
  g.add(rightHead)

  // optional spot lights for headlights (attach but leave their intensity low to avoid brightening scene too much)
  const spot1 = new THREE.SpotLight(0xffffee, 1.2, 20, Math.PI / 6, 0.5, 2)
  spot1.position.copy(leftHead.position)
  spot1.target.position.set(leftHead.position.x, leftHead.position.y - 1.5, leftHead.position.z + 6)
  g.add(spot1)
  g.add(spot1.target)
  const spot2 = new THREE.SpotLight(0xffffee, 1.2, 20, Math.PI / 6, 0.5, 2)
  spot2.position.copy(rightHead.position)
  spot2.target.position.set(rightHead.position.x, rightHead.position.y - 1.5, rightHead.position.z + 6)
  g.add(spot2)
  g.add(spot2.target)

  // cargo box
  const cargoBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.2, 4.5), cargoMat)
  cargoBase.position.set(0, 1.05, -1.5)
  cargoBase.castShadow = true
  g.add(cargoBase)

  const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.5, 4.5), cargoMat)
  leftSide.position.set(-1.25, 2.25, -1.5)
  leftSide.castShadow = true
  g.add(leftSide)
  const rightSide = leftSide.clone()
  rightSide.position.set(1.25, 2.25, -1.5)
  g.add(rightSide)

  const cargoBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 0.15), cargoMat)
  cargoBack.position.set(0, 2.25, -3.7)
  cargoBack.castShadow = true
  g.add(cargoBack)

  // wheels detailed
  const wheelDefs = [
    { x: -1.3, y: 0.6, z: 3.2 },
    { x: 1.3, y: 0.6, z: 3.2 },
    { x: -1.3, y: 0.6, z: -2.2 },
    { x: 1.3, y: 0.6, z: -2.2 },
  ]
  wheelDefs.forEach(pos => {
    const wheelGroup = new THREE.Group()
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 32), tireMat)
    tire.rotation.z = Math.PI / 2
    tire.castShadow = true
    wheelGroup.add(tire)
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.42, 6), rimMat)
    rim.rotation.z = Math.PI / 2
    wheelGroup.add(rim)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 16), new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.4, metalness: 0.8 }))
    hub.rotation.z = Math.PI / 2
    wheelGroup.add(hub)
    wheelGroup.position.set(pos.x, pos.y, pos.z)
    g.add(wheelGroup)
  })

  // tail lights
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.6 })
  const leftTail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.1), tailMat)
  leftTail.position.set(-1, 2, -3.75)
  g.add(leftTail)
  const rightTail = leftTail.clone()
  rightTail.position.set(1, 2, -3.75)
  g.add(rightTail)

  // chrome bumper detail
  const chrome = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.3), new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.2, metalness: 0.95 }))
  chrome.position.set(0, 0.6, 5)
  g.add(chrome)

  g.userData = { kind: 'truck', resourceId: resource.id }
  return g
}

export const createCranePlaceholder = (resource: AnyResource): THREE.Group => {
  // Create a larger tower crane (tower + jib + counter-jib + trolley + hook) resembling the reference image.
  return createLargeCrane(resource, { towerHeight: 12, jibLength: 18, counterJibLength: 6 })
}

export const createLargeCrane = (resource: AnyResource, opts?: { towerHeight?: number; jibLength?: number; counterJibLength?: number }): THREE.Group => {
  const towerHeight = opts?.towerHeight ?? 12
  const jibLength = opts?.jibLength ?? 18
  const counterJib = opts?.counterJibLength ?? 6

  const group = new THREE.Group()
  // tower (lattice style using four corner posts and cross braces)
  const postThickness = 0.25
  // use realistic diamond plate material for crane structure
  const postMat = createCraneMaterial(0xffc107)
  const braceMat = createCraneMaterial(0xffb300)

  const half = 0.9
  const posts: THREE.Mesh[] = []
  for (const x of [-half, half]) {
    for (const z of [-half, half]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(postThickness, towerHeight, postThickness), postMat)
      post.position.set(x, towerHeight / 2, z)
      post.castShadow = true
      group.add(post)
      posts.push(post)
    }
  }

  // simple diagonal braces between posts
  const braceCount = Math.max(2, Math.floor(towerHeight / 3))
  for (let i = 0; i < braceCount; i++) {
    const y = (i / braceCount) * towerHeight + 1
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, half * 2 + 0.1), braceMat)
    b1.position.set(0, y, 0)
    b1.rotation.x = Math.PI / 2
    group.add(b1)
  }

  // slewing ring / cabin pedestal
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 0.6, 16), createTexturedMaterial(0x333333, 0.45))
  pedestal.position.set(0, towerHeight + 0.3, 0)
  pedestal.castShadow = true
  group.add(pedestal)

  // operator cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.2), createTexturedMaterial(0x2b2b2b, 0.35))
  cabin.position.set(-1.0, towerHeight + 0.8, 0)
  cabin.castShadow = true
  group.add(cabin)

  // jib (triangular truss approximated by side beams and crossbars)
  const jibY = towerHeight + 0.8
  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(jibLength, 0.18, 0.28), createCraneMaterial(0xffc107))
  mainBeam.position.set(jibLength / 2 - 0.5, jibY, 0)
  mainBeam.castShadow = true
  group.add(mainBeam)

  // top truss (two side rails)
  const railLeft = new THREE.Mesh(new THREE.BoxGeometry(jibLength, 0.06, 0.06), braceMat)
  railLeft.position.set(jibLength / 2 - 0.5, jibY + 0.18, -0.18)
  group.add(railLeft)
  const railRight = railLeft.clone()
  railRight.position.set(jibLength / 2 - 0.5, jibY + 0.18, 0.18)
  group.add(railRight)

  // crossbars along the jib
  const crossCount = Math.max(3, Math.floor(jibLength / 2.5))
  for (let i = 0; i <= crossCount; i++) {
    const x = (i / crossCount) * jibLength - 0.5
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), braceMat)
    cross.position.set(x, jibY, 0)
    cross.rotation.y = Math.PI / 2
    group.add(cross)
  }

  // counter-jib and weights
  const counterBeam = new THREE.Mesh(new THREE.BoxGeometry(counterJib, 0.16, 0.28), createCraneMaterial(0x999999))
  counterBeam.position.set(-counterJib / 2 + 0.5, jibY, 0)
  counterBeam.castShadow = true
  group.add(counterBeam)

  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.0), createTexturedMaterial(0x666666, 0.45))
  counterWeight.position.set(-counterJib + 0.2, jibY - 0.25, 0)
  counterWeight.castShadow = true
  group.add(counterWeight)

  // trolley + hook cable (trolley positioned near mid-jib by default)
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.6), createTexturedMaterial(0x2f2f2f, 0.35))
  const trolleyX = Math.max(1, Math.floor(jibLength / 3))
  trolley.position.set(trolleyX, jibY - 0.25, 0)
  trolley.castShadow = true
  group.add(trolley)

  // cable
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8), new THREE.MeshStandardMaterial({ color: '#222222', roughness: 0.2 }))
  cable.position.set(trolley.position.x, jibY - 1.6, 0)
  cable.castShadow = true
  group.add(cable)

  // hook / spreader
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.22), new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.25 }))
  hook.position.set(trolley.position.x, jibY - 3.0, 0)
  group.add(hook)

  // small ladder / access on tower front
  const ladderMat = new THREE.MeshStandardMaterial({ color: '#444444', roughness: 0.6 })
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.06, towerHeight * 0.9, 0.06), ladderMat)
  ladder.position.set(half - 0.08, towerHeight / 2, 0)
  group.add(ladder)

  group.userData = { kind: 'large-crane', resourceId: resource.id }
  // Scale up cranes for better visibility (2.5x as requested)
  group.scale.multiplyScalar(2.5)
  return group
}

export const createResourcePlaceholder = (resource: AnyResource): THREE.Group => {
  const t = ((resource.type ?? resource.typeCode ?? resource.kind) ?? '').toString().toLowerCase()
  if (t.includes('truck')) return createTruckPlaceholder(resource)
  if (t.includes('crane')) return createCranePlaceholder(resource)

  // fallback: simple marker
  const g = new THREE.Group()
  const mat = createTexturedMaterial(0xffcc00, 0.6)
  const mark = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 8), mat)
  mark.position.set(0, 0.5, 0)
  g.add(mark)
  g.userData = { kind: 'marker', resourceId: resource.id }
  return g
}

export default createResourcePlaceholder
