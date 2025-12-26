/**
 * PortInfrastructureModel - Modelo 3D do porto com plataforma central elevada
 */

import * as THREE from 'three'
export type RectFootprint = { cx: number; cz: number; halfWidth: number; halfDepth: number }
export type PortInfrastructureInstance = {
  object: THREE.Group
  roads?: RectFootprint[]
}

const createPortInfrastructureModel = (): PortInfrastructureInstance => {
  const group = new THREE.Group()

  // ========================================
  // CENTRAL PLATFORM
  // ========================================

  const platformHeight = 3
  const platformSize = 220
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
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  )
  platformTop.rotation.x = -Math.PI / 2
  platformTop.position.y = platformHeight + 0.02
  platformTop.receiveShadow = true
  group.add(platformTop)


  // basic curb dimensions (declared early so road sizing can account for them)
  const curbHeight = 0.3
  const curbThickness = 2

  // ========================================
  // ROADS & ASPHALT
  // ========================================

  // ========================================
  // ROADS (SIMPLIFIED CROSS)
  // ========================================

  const roads: RectFootprint[] = []
  const roadWidth = 10
  const roadThickness = 0.1
  const roadMaterial = new THREE.MeshStandardMaterial({
    color: '#333333',
    roughness: 0.95,
  })

  // Horizontal road
  const hRoad = new THREE.Mesh(new THREE.BoxGeometry(platformSize - 10, roadThickness, roadWidth), roadMaterial)
  hRoad.position.set(0, platformHeight + 0.05, 0)
  hRoad.receiveShadow = true
  group.add(hRoad)
  roads.push({ cx: 0, cz: 0, halfWidth: (platformSize - 10) / 2, halfDepth: roadWidth / 2 })

  // Vertical road
  const vRoad = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, roadThickness, platformSize - 10), roadMaterial)
  vRoad.position.set(0, platformHeight + 0.05, 0)
  vRoad.receiveShadow = true
  group.add(vRoad)
  roads.push({ cx: 0, cz: 0, halfWidth: roadWidth / 2, halfDepth: (platformSize - 10) / 2 })


  // ========================================
  // CURBS
  // ========================================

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

  // ========================================
  // BOLLARDS (EDGE MARKERS)
  // ========================================

  const bollardMat = new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.8, roughness: 0.25 })
  const bollardGeo = new THREE.CylinderGeometry(0.4, 0.6, 2.2, 8)
  const bollardSpacing = 18

  for (let x = -platformHalf + 6; x <= platformHalf - 6; x += bollardSpacing) {
    const bollard = new THREE.Mesh(bollardGeo, bollardMat)
    bollard.position.set(x, platformHeight + 1.1, -platformHalf - curbThickness)
    bollard.castShadow = true
    group.add(bollard)
  }
  for (let x = -platformHalf + 6; x <= platformHalf - 6; x += bollardSpacing) {
    const bollard = new THREE.Mesh(bollardGeo, bollardMat)
    bollard.position.set(x, platformHeight + 1.1, platformHalf + curbThickness)
    bollard.castShadow = true
    group.add(bollard)
  }
  for (let z = -platformHalf + 6; z <= platformHalf - 6; z += bollardSpacing) {
    const bollard = new THREE.Mesh(bollardGeo, bollardMat)
    bollard.position.set(-platformHalf - curbThickness, platformHeight + 1.1, z)
    bollard.castShadow = true
    group.add(bollard)
  }
  for (let z = -platformHalf + 6; z <= platformHalf - 6; z += bollardSpacing) {
    const bollard = new THREE.Mesh(bollardGeo, bollardMat)
    bollard.position.set(platformHalf + curbThickness, platformHeight + 1.1, z)
    bollard.castShadow = true
    group.add(bollard)
  }

  // ========================================
  // CORNER LIGHTS
  // ========================================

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

  // ========================================
  // SEA FLOOR (BASE GROUND PLANE)
  // ========================================

  const seaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({
      color: '#34495E',
      metalness: 0.1,
      roughness: 0.9,
    })
  )
  seaFloor.rotation.x = -Math.PI / 2
  seaFloor.position.y = -0.5
  seaFloor.receiveShadow = true
  group.add(seaFloor)

  return { object: group, roads }
}

export default createPortInfrastructureModel
