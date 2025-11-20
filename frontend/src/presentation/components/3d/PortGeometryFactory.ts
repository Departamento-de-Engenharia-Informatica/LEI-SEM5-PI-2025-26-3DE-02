import * as THREE from 'three'

// Lightweight types to avoid coupling — adapt imports if you have strong DTO types
type DockDto = any
type StorageAreaDto = any
type ResourceAssignedAreaDto = any

export class PortGeometryFactory {
  static createDock(dock: DockDto, index: number, resources: ResourceAssignedAreaDto[]): THREE.Group {
    const group = new THREE.Group()
    group.name = `Dock_${dock?.id ?? index}_${dock?.name ?? 'Dock'}`

    const dockLength = (dock?.lengthMeters ?? 300) * 0.1
    const baseX = -30 + index * 50
    const baseZ = -40

    const platformGeo = new THREE.BoxGeometry(dockLength, 0.5, 2)
    const platformMat = new THREE.MeshStandardMaterial({ color: 0x5a5a5a, metalness: 0.4, roughness: 0.6 })
    const platform = new THREE.Mesh(platformGeo, platformMat)
    platform.position.set(baseX, 0.25, baseZ - 10)
    platform.castShadow = true
    platform.receiveShadow = true
    group.add(platform)

    // STS cranes are not shown directly on the dock by default.
    // Creation of detailed dock-mounted cranes has been disabled to keep docks visually cleaner.

    const label = this.createTextSprite(`⚓ ${dock?.name ?? 'Dock'}`, 0xffffff)
    label.position.set(baseX, 4.5, baseZ)
    group.add(label)

    return group
  }

    // increase default detailed crane size for better visibility in scene
    // NOTE: scale applied at the end of the crane builder so positioning remains consistent
    // (applies when createDetailedCrane is used standalone)
    // -- handled below before returning the constructed group

  static createDetailedCrane(x: number, y: number, z: number, resource: ResourceAssignedAreaDto): THREE.Group {
    const group = new THREE.Group()
    group.userData = { resource }

    // Create a small textured material (color map + roughness map) to satisfy US 3.3.4
    const createTexturedMaterial = (colorHex: number, roughness = 0.4) => {
      // color map
      const canvas = document.createElement('canvas')
      canvas.width = 128
      canvas.height = 128
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = `#${colorHex.toString(16).padStart(6, '0')}`
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      // subtle stripes for visual variation
      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      for (let i = 0; i < 6; i++) ctx.fillRect(0, i * 8, canvas.width, 3)
      const colorTex = new THREE.CanvasTexture(canvas)
      colorTex.needsUpdate = true

      // roughness map (grayscale)
      const rough = document.createElement('canvas')
      rough.width = 64
      rough.height = 64
      const rctx = rough.getContext('2d')!
      const g = Math.floor(255 * roughness)
      rctx.fillStyle = `rgb(${g},${g},${g})`
      rctx.fillRect(0, 0, rough.width, rough.height)
      const roughTex = new THREE.CanvasTexture(rough)
      roughTex.needsUpdate = true

      return new THREE.MeshStandardMaterial({ map: colorTex, roughnessMap: roughTex, roughness, metalness: 0.6 })
    }

    const mainOrange = createTexturedMaterial(0xff6600, 0.4)
    const darkOrange = createTexturedMaterial(0xcc5200, 0.35)
    const steelGray = createTexturedMaterial(0x4a4a4a, 0.18)
    const cableBlack = createTexturedMaterial(0x1a1a1a, 0.28)

    // Railway base
    const railBaseGeo = new THREE.BoxGeometry(4.0, 0.5, 3.0)
    const railBase = new THREE.Mesh(railBaseGeo, darkOrange)
    railBase.position.set(x, y + 0.25, z + 1.5)
    railBase.castShadow = true
    group.add(railBase)

    // Wheels on rails
    const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.35, 16)
    const wheelMat = createTexturedMaterial(0x2c2c2c, 0.08)
    const wheelPositions = [
      [-1.7, 0, -1.2], [-1.7, 0, 1.2],
      [-0.6, 0, -1.2], [-0.6, 0, 1.2],
      [0.6, 0, -1.2], [0.6, 0, 1.2],
      [1.7, 0, -1.2], [1.7, 0, 1.2]
    ]
    wheelPositions.forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat)
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(x + (wx as number), y + (wy as number), z + 1.5 + (wz as number))
      group.add(wheel)
    })

    // Main vertical legs
    const mainLegHeight = 12.0
    const legGeo = new THREE.BoxGeometry(0.45, mainLegHeight, 0.45)

    const leg1 = new THREE.Mesh(legGeo, mainOrange)
    leg1.position.set(x - 1.5, y + mainLegHeight / 2, z - 6.0)
    leg1.castShadow = true
    group.add(leg1)

    const leg2 = leg1.clone()
    leg2.position.set(x + 1.5, y + mainLegHeight / 2, z - 6.0)
    group.add(leg2)

    const leg3 = new THREE.Mesh(legGeo, mainOrange)
    leg3.position.set(x - 1.5, y + mainLegHeight / 2, z + 3.0)
    leg3.castShadow = true
    group.add(leg3)

    const leg4 = leg3.clone()
    leg4.position.set(x + 1.5, y + mainLegHeight / 2, z + 3.0)
    group.add(leg4)

    // Bracing
    const braceGeo = new THREE.BoxGeometry(0.18, mainLegHeight * 0.85, 0.18)
    const brace1 = new THREE.Mesh(braceGeo, darkOrange)
    brace1.position.set(x, y + mainLegHeight / 2, z - 6.0)
    brace1.rotation.y = Math.PI / 4
    group.add(brace1)
    const brace2 = brace1.clone()
    brace2.rotation.y = -Math.PI / 4
    group.add(brace2)
    const brace3 = new THREE.Mesh(braceGeo, darkOrange)
    brace3.position.set(x, y + mainLegHeight / 2, z + 3.0)
    brace3.rotation.y = Math.PI / 4
    group.add(brace3)
    const brace4 = brace3.clone()
    brace4.rotation.y = -Math.PI / 4
    group.add(brace4)

    // Top beams
    const topHeight = y + mainLegHeight
    const mainBeamGeo = new THREE.BoxGeometry(0.7, 1.0, 9.2)
    const mainBeam = new THREE.Mesh(mainBeamGeo, mainOrange)
    mainBeam.position.set(x - 1.5, topHeight, z - 1.5)
    mainBeam.castShadow = true
    group.add(mainBeam)
    const mainBeam2 = mainBeam.clone()
    mainBeam2.position.set(x + 1.5, topHeight, z - 1.5)
    group.add(mainBeam2)

    // Cross beams
    const crossBeamGeo = new THREE.BoxGeometry(3.4, 0.7, 0.7)
    const crossBeam = new THREE.Mesh(crossBeamGeo, mainOrange)
    crossBeam.position.set(x, topHeight, z - 6.0)
      // scale up the detailed crane for visibility
      group.scale.multiplyScalar(2.5)
        return group
    group.add(crossBeam)
    const crossBeam2 = crossBeam.clone()
    crossBeam2.position.set(x, topHeight, z + 3.0)
    group.add(crossBeam2)

    // Boom
    const boomLength = 22.0
    const boomGeo = new THREE.BoxGeometry(0.6, 0.8, boomLength)
    const boom = new THREE.Mesh(boomGeo, mainOrange)
    boom.position.set(x, topHeight - 0.6, z - 6.0 - boomLength / 2)
    boom.castShadow = true
    group.add(boom)

    // Supports and trusses
    const supportGeo = new THREE.BoxGeometry(0.25, 5.5, 0.25)
    const support1 = new THREE.Mesh(supportGeo, darkOrange)
    support1.position.set(x - 0.8, topHeight - 2.8, z - 6.5)
    support1.rotation.x = -Math.PI / 5
    group.add(support1)
    const support2 = support1.clone()
    support2.position.set(x + 0.8, topHeight - 2.8, z - 6.5)
    group.add(support2)

    const trussGeo = new THREE.BoxGeometry(0.3, 0.3, boomLength - 2)
    const truss1 = new THREE.Mesh(trussGeo, darkOrange)
    truss1.position.set(x - 0.5, topHeight - 1.2, z - 6.0 - boomLength / 2)
    group.add(truss1)
    const truss2 = truss1.clone()
    truss2.position.set(x + 0.5, topHeight - 1.2, z - 6.0 - boomLength / 2)
    group.add(truss2)

    const boomTipGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2)
    const boomTip = new THREE.Mesh(boomTipGeo, darkOrange)
    boomTip.position.set(x, topHeight - 0.6, z - 6.0 - boomLength + 0.6)
    boomTip.castShadow = true
    group.add(boomTip)

    const counterWeightGeo = new THREE.BoxGeometry(2.5, 1.5, 2.0)
    const counterWeight = new THREE.Mesh(counterWeightGeo, createTexturedMaterial(0x3a3a3a, 0.4))
    counterWeight.position.set(x, topHeight - 0.8, z + 4.5)
    counterWeight.castShadow = true
    group.add(counterWeight)

    // Trolley
    const trolleyPos = z - 6.0 - boomLength * 0.6
    const trolleyGeo = new THREE.BoxGeometry(1.4, 1.2, 1.8)
    const trolley = new THREE.Mesh(trolleyGeo, createTexturedMaterial(0xff4400, 0.3))
    trolley.position.set(x, topHeight - 1.5, trolleyPos)
    trolley.castShadow = true
    group.add(trolley)

    const trolleyWheelGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.7, 12)
    for (let i = 0; i < 4; i++) {
      const wheelX = x + (i % 2 === 0 ? -0.5 : 0.5)
      const wheelZ = trolleyPos + (i < 2 ? -0.7 : 0.7)
      const wheel = new THREE.Mesh(trolleyWheelGeo, wheelMat)
      wheel.rotation.x = Math.PI / 2
      wheel.position.set(wheelX, topHeight - 0.6, wheelZ)
      group.add(wheel)
    }

    // Motor housing
    const motorGeo = new THREE.BoxGeometry(1.0, 0.8, 1.2)
    const motor = new THREE.Mesh(motorGeo, createTexturedMaterial(0x3a3a3a, 0.25))
    motor.position.set(x, topHeight - 2.2, trolleyPos)
    group.add(motor)

    // Cables and spreader
    const cableTopHeight = topHeight - 2.5
    const spreaderHeight = y + 3.5
    const cableLength = cableTopHeight - spreaderHeight
    const cableGeo = new THREE.CylinderGeometry(0.05, 0.05, cableLength, 8)
    const cableOffsets = [[-0.5, -0.7], [-0.5, 0.7], [0.5, -0.7], [0.5, 0.7]]
    cableOffsets.forEach(([cx, cz]) => {
      const cable = new THREE.Mesh(cableGeo, cableBlack)
      cable.position.set(x + (cx as number), cableTopHeight - cableLength / 2, trolleyPos + (cz as number))
      cable.castShadow = true
      group.add(cable)
    })

    const spreaderFrameGeo = new THREE.BoxGeometry(2.6, 0.3, 1.3)
    const spreaderFrame = new THREE.Mesh(spreaderFrameGeo, createTexturedMaterial(0xffcc00, 0.4))
    spreaderFrame.position.set(x, spreaderHeight, trolleyPos)
    spreaderFrame.castShadow = true
    group.add(spreaderFrame)

    const crossBeamSpreaderGeo = new THREE.BoxGeometry(0.15, 0.3, 1.3)
    const crossBeamSpreader1 = new THREE.Mesh(crossBeamSpreaderGeo, createTexturedMaterial(0xffaa00, 0.4))
    crossBeamSpreader1.position.set(x, spreaderHeight, trolleyPos)
    group.add(crossBeamSpreader1)

    // Twist locks
    const twistLockGeo = new THREE.BoxGeometry(0.18, 0.35, 0.18)
    const twistLockMat = createTexturedMaterial(0x2c2c2c, 0.08)
    const lockPositions = [[-1.25, -0.2, -0.6], [-1.25, -0.2, 0.6], [1.25, -0.2, -0.6], [1.25, -0.2, 0.6]]
    lockPositions.forEach(([lx, ly, lz]) => {
      const lock = new THREE.Mesh(twistLockGeo, twistLockMat)
      lock.position.set(x + (lx as number), spreaderHeight + (ly as number), trolleyPos + (lz as number))
      group.add(lock)
    })

    // Cabin
    const cabinGeo = new THREE.BoxGeometry(1.5, 1.8, 2.2)
    const cabinMat = createTexturedMaterial(0xf5f5f5, 0.5)
    const cabin = new THREE.Mesh(cabinGeo, cabinMat)
    cabin.position.set(x + 2.2, topHeight - 2.0, z - 1.5)
    cabin.castShadow = true
    group.add(cabin)

    const windowGeo1 = new THREE.BoxGeometry(1.3, 1.2, 0.08)
    const windowMat = new THREE.MeshStandardMaterial({ color: 0xa8d8ea, metalness: 0.95, roughness: 0.02, transparent: true, opacity: 0.4 })
    const windowFront = new THREE.Mesh(windowGeo1, windowMat)
    windowFront.position.set(x + 2.2, topHeight - 2.0, z - 2.6)
    group.add(windowFront)

    const windowGeo2 = new THREE.BoxGeometry(0.08, 1.2, 1.8)
    const windowSide = new THREE.Mesh(windowGeo2, windowMat)
    windowSide.position.set(x + 2.95, topHeight - 2.0, z - 1.5)
    group.add(windowSide)

    const platformGeo = new THREE.BoxGeometry(1.0, 0.15, 0.8)
    const platform = new THREE.Mesh(platformGeo, steelGray)
    platform.position.set(x + 2.2, topHeight - 2.9, z - 0.5)
    group.add(platform)

    // Warning lights
    const lightGeo = new THREE.SphereGeometry(0.18, 12, 12)
    const redLightMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 1.0 })
    const lights = [
      new THREE.Mesh(lightGeo, redLightMat),
      new THREE.Mesh(lightGeo, redLightMat),
      new THREE.Mesh(lightGeo, redLightMat),
      new THREE.Mesh(lightGeo, redLightMat),
      new THREE.Mesh(lightGeo, redLightMat)
    ]
    lights[0].position.set(x - 1.5, topHeight + 0.6, z - 6.0)
    lights[1].position.set(x + 1.5, topHeight + 0.6, z - 6.0)
    lights[2].position.set(x - 1.5, topHeight + 0.6, z + 3.0)
    lights[3].position.set(x + 1.5, topHeight + 0.6, z + 3.0)
    lights[4].position.set(x, topHeight - 0.2, z - 6.0 - boomLength + 0.6)
    lights.forEach(l => group.add(l))

    return group
  }

  static createStorageArea(storage: StorageAreaDto, index: number, isWarehouse: boolean, warehouseIndex: number, containerIndex: number): THREE.Group {
    const group = new THREE.Group()
    group.name = `Storage_${storage?.id ?? index}_${storage?.name ?? 'Storage'}`
    return group
  }

  private static createTextSprite(text: string, color: number): THREE.Sprite {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    canvas.width = 512
    canvas.height = 128
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`
    ctx.font = 'bold 48px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 256, 64)
    const texture = new THREE.CanvasTexture(canvas)
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true })
    const sprite = new THREE.Sprite(spriteMat)
    sprite.scale.set(20, 5, 1)
    return sprite
  }
}
