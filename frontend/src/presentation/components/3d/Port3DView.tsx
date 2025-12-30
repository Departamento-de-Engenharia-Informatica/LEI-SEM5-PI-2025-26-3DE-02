/**
 * Componente Port3DView - Visualizacao 3D completa do porto
 * Sprint B - User Story 3.3.1
 *
 * Esta versao utiliza three.js puro (sem react-three-fiber) para renderizar
 * o porto com camara orbit, luzes e modelos customizados.
 */

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
import { Sky } from 'three/examples/jsm/objects/Sky'
import { useTranslation } from 'react-i18next'
import createDockModel, { DockModelInstance } from './DockModel'
import createWarehouseModel, { WarehouseModelInstance } from './WarehouseModel'
import createVesselModel, { VesselModelInstance } from './VesselModel'
import { createSTSCraneModel, STSCraneModelInstance } from './STSCraneModel'
import createPortInfrastructureModel from './PortInfrastructureModel'
import createResourcePlaceholder from './ResourceModels'
import createSeaPlane, { SeaPlaneInstance } from './SeaPlane'
import { resourceContainer } from '@/infrastructure/resource/di/resourceContainer'
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer'
import { Resource } from '@/domain/resource/entities/Resource'
import { PortData } from '@/types/port3d'
import { fetchPortData } from '@/data/portDataService'
import { visualizationService } from '@/infrastructure/visualization/visualizationService'
import { useAuth } from '@/contexts/AuthContext'

const LoadingFallback = () => {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-center h-full bg-gray-900 text-white">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p>{t('port3d.loading')}</p>
      </div>
    </div>
  )
}

type HoverInfo = {
  title: string
  subtitle: string
  details?: string
  // Restricted information (only visible to Port Authorities and Logistics Operators)
  restrictedInfo?: {
    status?: string
    eta?: string
    etd?: string
    operations?: string
  }
}

type InteractionData = {
  onHover?: (hovered: boolean) => void
  info: HoverInfo
}


const Port3DView = () => {
  const { t } = useTranslation()
  const { user } = useAuth()
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const [portData, setPortData] = useState<PortData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedInfo, setSelectedInfo] = useState<HoverInfo | null>(null)
  const selectedInfoRef = useRef<((info: HoverInfo | null) => void)>(() => { })
  const [approvedVesselsCount, setApprovedVesselsCount] = useState(0)
  const [resourcesCount, setResourcesCount] = useState(0)

  // Check if user has permission to see restricted information (Port Authority or Logistics Operator)
  const canViewRestrictedInfo = user?.role === 'PortAuthorityOfficer' || user?.role === 'LogisticsOperator' || user?.role === 'Administrator'

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const data = await fetchPortData()
        setPortData(data)
      } catch (err) {
        setError('Failed to load port data')
        console.error('Error loading port data:', err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  useEffect(() => {
    if (!portData || !containerRef.current) {
      return
    }

    const container = containerRef.current
    const { clientWidth, clientHeight } = container

    // Connect ref to React state for selection info
    selectedInfoRef.current = setSelectedInfo

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      logarithmicDepthBuffer: true // Helps reduce z-fighting
    })
    renderer.setSize(clientWidth, clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    // Tone mapping realista para melhor contraste e cores
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2
    renderer.outputColorSpace = THREE.SRGBColorSpace

    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    // ========================================
    // SCENE SETUP
    // ========================================

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#8ec5ff')
    scene.fog = new THREE.Fog(0x8ec5ff, 400, 2000)

    const camera = new THREE.PerspectiveCamera(60, clientWidth / clientHeight, 0.1, 3000)
    camera.position.set(80, 60, 80)

    // ========================================
    // CAMERA CONTROLS
    // ========================================

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 80
    controls.maxDistance = 700
    controls.maxPolarAngle = Math.PI / 2.1
    controls.target.set(0, 0, 0)
    controls.mouseButtons = {
      LEFT: undefined,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE
    }
    controls.enablePan = false

    // ========================================
    // LIGHTING SYSTEM
    // ========================================

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3)
    scene.add(ambientLight)

    // Sol principal - luz direcional forte com sombras suaves
    const sunLight = new THREE.DirectionalLight(0xfff5e6, 2.5)
    sunLight.position.set(100, 80, 50)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.set(4096, 4096)
    sunLight.shadow.camera.near = 0.5
    sunLight.shadow.camera.far = 500
    sunLight.shadow.bias = -0.0001
    sunLight.shadow.normalBias = 0.02
    const shadowCam = sunLight.shadow.camera as THREE.OrthographicCamera
    const shadowRange = 150
    shadowCam.left = -shadowRange
    shadowCam.right = shadowRange
    shadowCam.top = shadowRange
    shadowCam.bottom = -shadowRange
    scene.add(sunLight)

    // Luz hemisférica para simular reflexão do céu e chão
    const hemisphereLight = new THREE.HemisphereLight('#87CEEB', '#8B7355', 0.6)
    scene.add(hemisphereLight)

    // Luz de preenchimento suave para reduzir sombras duras
    const fillLight = new THREE.DirectionalLight(0x9db4c8, 0.4)
    fillLight.position.set(-50, 40, -50)
    scene.add(fillLight)

    // Luz de destaque para detalhes metálicos
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.3)
    rimLight.position.set(-80, 30, 80)
    scene.add(rimLight)

    const sky = new Sky()
    sky.scale.setScalar(450000)
    sky.material.uniforms.sunPosition.value.set(100, 20, 100)
    sky.material.uniforms.turbidity.value = 10
    sky.material.uniforms.rayleigh.value = 2
    sky.material.uniforms.mieCoefficient.value = 0.005
    sky.material.uniforms.mieDirectionalG.value = 0.8
    scene.add(sky)

    // Grid removed to show clean water surface
    // const grid = new THREE.GridHelper(800, 32, new THREE.Color('#3b82f6'), new THREE.Color('#6b7280'))
    // grid.position.set(0, -0.01, 0)
    // scene.add(grid)

    const updatables: Array<(elapsed: number) => void> = []
    const interactiveObjects: THREE.Object3D[] = []
    const interactionMap = new Map<THREE.Object3D, InteractionData>()

    const registerInteractive = (object: THREE.Object3D, info: HoverInfo, onHover?: (hovered: boolean) => void) => {
      interactiveObjects.push(object)
      interactionMap.set(object, { info, onHover })
    }

    // ========================================
    // SELECTION SYSTEM
    // ========================================

    const selectionHelper = new THREE.BoxHelper(new THREE.Mesh(), 0xffff00)
    selectionHelper.visible = false
    // Tweak material to be more visible but not intrusive
    if (selectionHelper.material instanceof THREE.LineBasicMaterial) {
      selectionHelper.material.depthTest = false
      selectionHelper.material.opacity = 0.8
      selectionHelper.material.transparent = true
      selectionHelper.material.linewidth = 2
    }
    scene.add(selectionHelper)

    let selectedObject: THREE.Object3D | null = null
    let targetCameraFocus: THREE.Vector3 | null = null
    let targetCameraPos: THREE.Vector3 | null = null

    // ========================================
    // DYNAMIC SPOTLIGHT FOR SELECTED ELEMENTS
    // User Story 4.2.5 - Sprint C
    // ========================================
    
    // Create a powerful spotlight that illuminates the selected element
    // The spotlight must be very bright to be visible against the sky and ambient lighting
    const selectionSpotlight = new THREE.SpotLight(0xffffff, 200) // Extremely high intensity to overcome sky
    selectionSpotlight.angle = Math.PI / 8 // ~22.5 degree cone (more focused)
    selectionSpotlight.penumbra = 0.6 // 60% soft edge transition for clearly visible penumbra
    selectionSpotlight.decay = 1 // Less decay for stronger reach
    selectionSpotlight.distance = 1000 // Extended range
    selectionSpotlight.castShadow = false // Disabled for performance
    selectionSpotlight.visible = false // Initially off
    scene.add(selectionSpotlight)
    scene.add(selectionSpotlight.target)
    
    // Store original light intensities for restoration
    const originalLightIntensities = {
      ambient: ambientLight.intensity,
      hemisphere: hemisphereLight.intensity,
      sun: sunLight.intensity,
      fill: fillLight.intensity,
      rim: rimLight.intensity
    }

    // ========================================
    // WATER PLANE
    // ========================================

    let seaPlane: SeaPlaneInstance | null = null
      ; (async () => {
        try {
          console.log('[Port3DView] Fetching water visualization settings from backend...')
          const vizSettings = await visualizationService.getVisualizationSettings()
          console.log('[Port3DView] Visualization settings received:', vizSettings)
          const waterConfig = vizSettings.elements['water']
          console.log('[Port3DView] Water config:', waterConfig)

          if (waterConfig) {
            const useThreeJsWater = waterConfig.material.colorMap === 'threejs:water'
            console.log('[Port3DView] Water geometry:', waterConfig.geometry)
            console.log('[Port3DView] Water position Y:', waterConfig.geometry?.positionY)

            seaPlane = createSeaPlane({
              width: waterConfig.geometry?.width,
              depth: waterConfig.geometry?.height,
              useThreeJsWater,
              waterColor: waterConfig.material.baseColor,
              geometry: waterConfig.geometry
            })

            if (seaPlane) {
              scene.add(seaPlane.mesh)
              console.log('[Port3DView] Water mesh position:', seaPlane.mesh.position)
              if (seaPlane.update) {
                updatables.push(seaPlane.update)
              }
            }
            console.log('[Port3DView] Water plane added with Three.js Water:', useThreeJsWater)
          }
        } catch (error) {
          console.error('[Port3DView] Failed to load water visualization settings:', error)
          // Fallback: add basic water plane at correct position
          seaPlane = createSeaPlane({
            width: 10000,
            depth: 10000,
            geometry: { positionX: 0, positionY: -1, positionZ: 0, rotationX: -Math.PI / 2, rotationY: 0, rotationZ: 0 }
          })
          if (seaPlane) {
            scene.add(seaPlane.mesh)
            if (seaPlane.update) {
              updatables.push(seaPlane.update)
            }
          }
        }
      })()

    // ========================================
    // PORT INFRASTRUCTURE (PLATFORM & ROADS)
    // ========================================

    const portInfrastructure = createPortInfrastructureModel()
    scene.add(portInfrastructure.object)
    const roads = (portInfrastructure as any).roads || []

    const isOnRoad = (x: number, z: number, margin = 0) => {
      for (const r of roads) {
        if (x >= r.cx - r.halfWidth - margin && x <= r.cx + r.halfWidth + margin && z >= r.cz - r.halfDepth - margin && z <= r.cz + r.halfDepth + margin) return true
      }
      return false
    }

      // ========================================
      // RESOURCES (CRANES, TRUCKS)
      // ========================================

      ; (async () => {
        try {
          const resources: Resource[] = await resourceContainer.getAllResourcesUseCase().execute()
          setResourcesCount(resources.length)
          console.debug('[Port3DView] resources.count', resources.length)

          // Place every resource as a perimeter placeholder around the platform.
          if (resources.length > 0) {
            const platformY = 3 // must match PortInfrastructureModel platformHeight
            const platformHalf = 110
            const perimeterOffset = 6
            const jitter = 20
            const innerMargin = 20 // margin inside the platform where cranes may sit
            // helper: check whether a given x,z point is inside any warehouse/storage footprint
            const isInsideAnyWarehouse = (x: number, z: number, margin = 0) => {
              for (const w of portData.warehouses) {
                const wx = (w.position && w.position[0]) || 0
                const wz = (w.position && w.position[2]) || 0
                const halfW = ((w.dimensions && w.dimensions[0]) || 0) / 2 + margin
                const halfD = ((w.dimensions && w.dimensions[2]) || 0) / 2 + margin
                if (x >= wx - halfW && x <= wx + halfW && z >= wz - halfD && z <= wz + halfD) return true
              }
              return false
            }
            resources.forEach((res, idx) => {
              const model = createResourcePlaceholder(res)

              const t = (res.kind ?? '').toString().toLowerCase()
              let x = 0
              let z = 0

              if (t.includes('crane')) {
                // place cranes inside the port rectangle (within platform area), not on the perimeter
                const innerHalf = Math.max(30, platformHalf - innerMargin)
                // try several times to avoid placing over warehouses
                let attempts = 0
                const maxAttempts = 12
                do {
                  x = (Math.random() * 2 - 1) * innerHalf
                  z = (Math.random() * 2 - 1) * innerHalf
                  attempts++
                } while ((isInsideAnyWarehouse(x, z, 1) || isOnRoad(x, z, 1)) && attempts < maxAttempts)
                // if still inside after retries, nudge outside along X
                if (isInsideAnyWarehouse(x, z, 1) || isOnRoad(x, z, 1)) {
                  x = Math.sign(x || 1) * (innerHalf + innerMargin)
                }
                model.position.set(x, platformY + 0.5, z)
                model.lookAt(new THREE.Vector3(0, platformY + 0.5, 0))
                console.debug('[Port3DView] place crane inside', { id: res.id, x, z })
                // keep cranes anchored but do not hover; trucks will hover
              } else if (t.includes('truck')) {
                // place trucks inside the port facility at platform level (no flying)
                const innerHalf = Math.max(30, platformHalf - innerMargin)
                // try several times to avoid placing over warehouses
                let attemptsT = 0
                const maxAttemptsT = 12
                do {
                  x = (Math.random() * 2 - 1) * innerHalf
                  z = (Math.random() * 2 - 1) * innerHalf
                  attemptsT++
                } while ((isInsideAnyWarehouse(x, z, 0.5) || isOnRoad(x, z, 0.5)) && attemptsT < maxAttemptsT)
                // if still inside after retries, push to nearest safe edge
                if (isInsideAnyWarehouse(x, z, 0.5) || isOnRoad(x, z, 0.5)) {
                  x = Math.sign(x || 1) * (innerHalf + innerMargin)
                }
                // truck models are roughly 0.7 high; position their center so the bottom sits on the platform top
                const truckHalfHeight = 0.35
                const baseY = platformY + truckHalfHeight + 0.01
                model.position.set(x, baseY, z)
                model.lookAt(new THREE.Vector3(0, baseY, 0))
                // small subtle hover (reduced) to keep them visually alive but not floating
                const phase = Math.random() * Math.PI * 2
                updatables.push((elapsed: number) => {
                  model.position.y = baseY + Math.sin(elapsed * 1.6 + phase) * 0.06
                })
                console.debug('[Port3DView] place truck at platform level', { id: res.id, x, z })
              } else {
                // trucks and other resources stay on the perimeter ring
                let angle = (idx / resources.length) * Math.PI * 2
                let radius = platformHalf + perimeterOffset + Math.random() * jitter
                let attemptsP = 0
                const maxAttemptsP = 16
                do {
                  x = Math.cos(angle) * radius
                  z = Math.sin(angle) * radius
                  // if this point intersects a warehouse, try a slightly different angle/radius
                  angle += (Math.random() - 0.5) * 0.4
                  radius = platformHalf + perimeterOffset + Math.random() * jitter
                  attemptsP++
                } while ((isInsideAnyWarehouse(x, z, 0.5) || isOnRoad(x, z, 0.5)) && attemptsP < maxAttemptsP)
                model.position.set(x, platformY + 0.5, z)
                model.lookAt(new THREE.Vector3(0, platformY + 0.5, 0))
                console.debug('[Port3DView] place perimeter resource', { id: res.id, kind: t, x, z })
              }

              model.name = `resource_${res.id}_${res.code ?? ''}`
              scene.add(model)

              registerInteractive(model, { title: res.code ?? `Resource ${res.id}`, subtitle: res.kind ?? 'resource', details: res.description }, (h) => {
                model.traverse((o) => {
                  if ((o as THREE.Mesh).material) {
                    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial
                    try { m.emissive = h ? new THREE.Color(0x222222) : new THREE.Color(0x000000) } catch { }
                  }
                })
              })
            })
          }
        } catch (err) {
          console.warn('Failed to load resources for 3D view', err)
        }
      })()

    // ========================================
    // DOCKS
    // ========================================

    portData.docks.forEach((dock) => {
      const dockModel: DockModelInstance = createDockModel({
        position: dock.position,
        dimensions: dock.dimensions,
        color: dock.color,
        label: dock.name,
        status: dock.status,
        rotation: dock.rotation,
      })
      scene.add(dockModel.object)
      registerInteractive(dockModel.object, {
        title: dock.name,
        subtitle: t('port3d.overview.dock'),
        details: t('port3d.dock.description', { name: dock.name }),
        restrictedInfo: {
          status: dock.status,
          operations: dock.numberOfSTSCranes ? t('port3d.dock.stsCranesCount', { count: dock.numberOfSTSCranes }) : undefined,
        },
      }, dockModel.onHover)

      // Render STS Cranes if count > 0
      if (dock.numberOfSTSCranes && dock.numberOfSTSCranes > 0) {
        const count = dock.numberOfSTSCranes
        // Use dock.dimensions[0] as the FULL visual length (matching DockModel's internal math)
        const fullLength = dock.dimensions[0]
        const spacing = fullLength / (count + 1)
        const rotation = dock.rotation || 0

        // Calculate direction to ocean (assuming port center is at 0,0,0)
        const dist = Math.sqrt(dock.position[0] * dock.position[0] + dock.position[2] * dock.position[2])
        const dirX = dist > 0.1 ? dock.position[0] / dist : 0
        const dirZ = dist > 0.1 ? dock.position[2] / dist : -1

        // Dock surface height: position[1]*0.5 + height/2
        // Default height in portDataService is 1.2
        const dockHeight = dock.dimensions[1]
        const surfaceY = (dock.position[1] * 0.5) + (dockHeight / 2)

        for (let i = 1; i <= count; i++) {
          // Local X offset along dock length (-half to +half)
          const localX = -fullLength / 2 + i * spacing

          // Nudge towards water edge (dock width is dimensions[2])
          const dockWidth = dock.dimensions[2]
          const nudgeAmount = dockWidth * 0.3 // Place them near the edge facing ocean

          // Pivot around dock center and apply ocean-side nudge
          const worldX = dock.position[0] + (localX * Math.cos(rotation)) + (dirX * nudgeAmount)
          const worldZ = dock.position[2] - (localX * Math.sin(rotation)) + (dirZ * nudgeAmount)

          const craneModel: STSCraneModelInstance = createSTSCraneModel({
            position: [worldX, surfaceY, worldZ],
            rotation: rotation,
          })
          scene.add(craneModel.object)
          if (craneModel.update) updatables.push(craneModel.update)

          registerInteractive(craneModel.object, {
            title: t('port3d.stsCrane.title', { index: i }),
            subtitle: `${dock.name}`,
            details: t('port3d.stsCrane.details'),
          })
        }
      }
    })

    // ========================================
    // WAREHOUSES & STORAGE YARDS
    // ========================================

    const placedFootprints: Array<{ cx: number; cz: number; halfW: number; halfD: number }> = []

    // Platform boundary constraints (must match PortInfrastructureModel)
    const platformHalf = 110 // half of platformSize (220/2)
    const boundaryMargin = 4 // safety margin from platform edge

    // Helper function to check if two rectangles overlap
    const rectsOverlap = (a: { cx: number; cz: number; halfW: number; halfD: number }, b: { cx: number; cz: number; halfW: number; halfD: number }) => {
      return !(a.cx + a.halfW < b.cx - b.halfW || a.cx - a.halfW > b.cx + b.halfW || a.cz + a.halfD < b.cz - b.halfD || a.cz - a.halfD > b.cz + b.halfD)
    }

    // Helper to check if a position has ANY collisions
    const hasAnyCollision = (wx: number, wz: number, halfW: number, halfD: number): boolean => {
      const rect = { cx: wx, cz: wz, halfW, halfD }

      // Check against roads
      for (const r of roads) {
        if (rectsOverlap(rect, { cx: r.cx, cz: r.cz, halfW: r.halfWidth, halfD: r.halfDepth })) {
          return true
        }
      }

      // Check against already placed warehouses
      for (const p of placedFootprints) {
        if (rectsOverlap(rect, { cx: p.cx, cz: p.cz, halfW: p.halfW, halfD: p.halfD })) {
          return true
        }
      }

      return false
    }

    portData.warehouses.forEach((warehouse, warehouseIdx) => {
      let wx = (warehouse.position && warehouse.position[0]) || 0
      let wz = (warehouse.position && warehouse.position[2]) || 0
      const halfW = ((warehouse.dimensions && warehouse.dimensions[0]) || 0) / 2
      const halfD = ((warehouse.dimensions && warehouse.dimensions[2]) || 0) / 2

      // Clamp initial position to platform boundaries
      const maxX = platformHalf - halfW - boundaryMargin
      const maxZ = platformHalf - halfD - boundaryMargin
      wx = Math.max(-maxX, Math.min(maxX, wx))
      wz = Math.max(-maxZ, Math.min(maxZ, wz))

      // Try to find a collision-free position
      let attempts = 0
      const maxAttempts = 50

      while (hasAnyCollision(wx, wz, halfW, halfD) && attempts < maxAttempts) {
        // Try different nudging strategies based on attempt number
        if (attempts < 10) {
          // First tries: nudge along X axis
          const direction = attempts % 2 === 0 ? 1 : -1
          wx += direction * (halfW + 3)
        } else if (attempts < 20) {
          // Next tries: nudge along Z axis
          const direction = (attempts - 10) % 2 === 0 ? 1 : -1
          wz += direction * (halfD + 3)
        } else if (attempts < 35) {
          // Diagonal nudges
          const xDir = (attempts - 20) % 2 === 0 ? 1 : -1
          const zDir = Math.floor((attempts - 20) / 2) % 2 === 0 ? 1 : -1
          wx += xDir * (halfW + 2)
          wz += zDir * (halfD + 2)
        } else {
          // Last resort: random positions within platform
          wx = (Math.random() * 2 - 1) * maxX
          wz = (Math.random() * 2 - 1) * maxZ
        }

        // Clamp to boundaries after each nudge
        wx = Math.max(-maxX, Math.min(maxX, wx))
        wz = Math.max(-maxZ, Math.min(maxZ, wz))

        attempts++
      }

      if (attempts >= maxAttempts && hasAnyCollision(wx, wz, halfW, halfD)) {
        console.warn(`[Port3DView] Could not find collision-free position for ${warehouse.name} after ${maxAttempts} attempts`)
      } else if (attempts > 0) {
        console.debug(`[Port3DView] Placed ${warehouse.name} after ${attempts} repositioning attempts at (${wx.toFixed(1)}, ${wz.toFixed(1)})`)
      }

      // Apply final position
      const finalPos: [number, number, number] = [wx, warehouse.position[1], wz]
      const subtitle = warehouse.category === 'yard' ? t('storageArea.form.typeOptions.yard') : t('storageArea.form.typeOptions.warehouse')
      const unitLabel = warehouse.category ? 'TEU' : 't'
      const warehouseModel: WarehouseModelInstance = createWarehouseModel({
        position: finalPos,
        dimensions: warehouse.dimensions,
        color: warehouse.color,
        label: warehouse.name,
        capacity: warehouse.capacity,
        currentLoad: warehouse.currentLoad,
        unitLabel,
        category: warehouse.category,
        rotation: warehouse.rotation,
      })
      scene.add(warehouseModel.object)
      const occupancyPercent = warehouse.capacity > 0 ? Math.round((warehouse.currentLoad / warehouse.capacity) * 100) : 0
      const storageStatus = occupancyPercent >= 90 ? 'full' : occupancyPercent >= 70 ? 'high' : occupancyPercent >= 40 ? 'medium' : 'low'
      registerInteractive(warehouseModel.object, {
        title: warehouse.name,
        subtitle,
        details: t('port3d.storageArea.description', { name: warehouse.name }),
        restrictedInfo: {
          status: t(`port3d.storageArea.status.${storageStatus}`, storageStatus),
          operations: t('port3d.storageArea.occupancy', { load: warehouse.currentLoad, capacity: warehouse.capacity, unit: unitLabel }),
        },
      }, warehouseModel.onHover)

      // Record placed footprint so subsequent warehouses avoid overlapping
      placedFootprints.push({ cx: finalPos[0], cz: finalPos[2], halfW, halfD })
    })

    // ========================================
    // VESSEL VISITS (APPROVED VESSELS AT DOCKS)
    // ========================================

    const approvedAtDock = new Map<string, any>()
      ; (async () => {
        try {
          const visits = await vesselVisitContainer.getAllVesselVisitsUseCase().execute()
          // only include visits that are approved and arriving today
          const today = new Date()
          const isSameDay = (dateStr?: string) => {
            if (!dateStr) return false
            const d = new Date(dateStr)
            return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
          }
          let approvedCount = 0


          // Visits may store `assignedDockId` as a number or as a dock name (e.g. "Dock 1").
          // Resolve the raw assigned value to the numeric `dock.id` used by `portData.docks`.
          visits.forEach((v: any) => {
            try {
              if (v.status !== 'Approved' || !v.estimatedArrival) return
              const same = isSameDay(v.estimatedArrival)
              // debug: log each visit and same-day check
              console.debug('[Port3DView] visit', { id: v.id, status: v.status, assignedDockId: v.assignedDockId, estimatedArrival: v.estimatedArrival, isSameDay: same })
              if (!same) return

              const raw = v.assignedDockId
              if (raw == null) return

              // Try multiple strategies to resolve the visit's assigned dock to the portData dock id.
              // portData.docks may use string ids like 'dock-1' while assignedDockId can be numeric (1), numeric string ('1'),
              // a numeric id (11), or a dock name ('Dock 1'). We'll try equality, name matching and numeric extraction.
              let dockId: any = undefined

              // direct match (strict)
              const direct = portData.docks.find((d) => d.id === raw || String(d.id) === String(raw))
              if (direct) {
                dockId = direct.id
              }

              // name match (case-insensitive)
              if (dockId == null && typeof raw === 'string') {
                const byName = portData.docks.find((d) => (d.name || '').toLowerCase() === raw.toLowerCase())
                if (byName) dockId = byName.id
              }

              // numeric extraction: find docks where id contains the numeric part (e.g. 'dock-1')
              if (dockId == null) {
                const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10)
                if (!Number.isNaN(num)) {
                  const byContains = portData.docks.find((d) => String(d.id).includes(String(num)) || Number(d.id) === num)
                  if (byContains) dockId = byContains.id
                }
              }

              console.debug('[Port3DView] resolveDock', { raw, resolved: dockId })

              if (dockId != null) {
                approvedAtDock.set(dockId, v)
                approvedCount++
                console.debug('[Port3DView] mapped visit to dock', { visitId: v.id, dockId })
              }
            } catch (err) {
              console.warn('Error resolving vessel visit dock mapping', err, v)
            }
          })

          setApprovedVesselsCount(approvedCount)
          console.debug('[Port3DView] approvedAtDock entries', Array.from(approvedAtDock.entries()))
        } catch (err) {
          console.warn('Failed to load vessel visits for 3D view', err)
        }

        // First, for each dock, if an approved visit exists assign a vessel placeholder there
        console.debug('[Port3DView] docks list', portData.docks.map((d) => ({ id: d.id, name: d.name, position: d.position })))

        // Fetch vessel material visualization settings ONCE
        let vesselElementMaterial: any = null
        try {
          const vizSettings = await visualizationService.getVisualizationSettings()
          vesselElementMaterial = vizSettings.elements['vessels']?.material
          console.log('[Port3DView] Vessel material settings (once):', vesselElementMaterial)
        } catch (error) {
          console.warn('[Port3DView] Failed to load vessel material settings (once):', error)
        }

        for (const dock of portData.docks) {
          console.debug('[Port3DView] checking dock', dock.id, dock.name)
          const visit = approvedAtDock.get(dock.id)
          if (!visit) {
            console.debug('[Port3DView] no approved visit for dock', dock.id)
            continue
          }
          console.debug('[Port3DView] approved visit found for dock', dock.id, visit.id)

          // compute vessel placeholder size similar to buildPlaceholderVessels
          const vesselWidth = (dock.dimensions[0] * 0.7) / 2
          const vesselDepth = (dock.dimensions[2] * 0.9) / 2
          const vesselHeight = 10 / 2

          const dockX = dock.position[0]
          const dockZ = dock.position[2]
          const rotation = dock.rotation || 0

          // Calculate outward direction based on dock rotation
          // Assuming dock front is along its local +Z axis (or -Z depending on convention)
          // In our case, the radial heuristic was dirX = posX/dist, dirZ = posZ/dist
          // We can combine them: if it's already snapped to an edge, we use the rotation.

          let dirX = Math.sin(rotation)
          let dirZ = Math.cos(rotation)

          // If rotation is 0, ship is at dockZ + offset
          // Let's check sign. If distance > 110 (it's on an edge), we probably want to face OUT.
          const dist = Math.sqrt(dockX * dockX + dockZ * dockZ)
          if (dist > 1) {
            // Heuristic: if current normal points INWARDS, flip it.
            const dot = dirX * dockX + dirZ * dockZ
            if (dot < 0) {
              dirX = -dirX
              dirZ = -dirZ
            }
          }

          const dockHalfThickness = dock.dimensions[2]
          const clearance = 6
          const offset = dockHalfThickness + vesselDepth + clearance

          const vesselPos: [number, number, number] = [
            dockX + dirX * offset,
            vesselHeight / 2,
            dockZ + dirZ * offset
          ]

          const vesselModel: VesselModelInstance = createVesselModel({
            position: vesselPos,
            dimensions: [vesselWidth, vesselHeight, vesselDepth],
            color: '#4169E1',
            label: `VV ${visit.id} (${visit.imoNumber ?? 'IMO'})`,
            type: 'container',
            isDockedAt: dock.name,
            operationalStatus: visit.operationalStatus,
            rotation: rotation,
            elementMaterial: vesselElementMaterial
          })
          vesselModel.object.name = `VV_${visit.id}_dock_${dock.id}`
          vesselModel.object.visible = true
          
          // Store vessel model reference for updates
          vesselModel.object.userData.vesselVisitId = visit.id
          vesselModel.object.userData.vesselModelInstance = vesselModel
          
          scene.add(vesselModel.object)
          console.debug('[Port3DView] added vessel model to scene', vesselModel.object.name, vesselPos)
          if (vesselModel.update) updatables.push(vesselModel.update)

          // Format dates for display
          const formatDate = (dateStr: string) => {
            try {
              const date = new Date(dateStr)
              const currentLang = t('language.en') === 'English' ? 'en-US' : 'pt-PT'
              return date.toLocaleString(currentLang, {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            } catch {
              return dateStr
            }
          }

          // Build detailed info with translations
          const crewCount = visit.crewMembers?.length || 0
          const cargoCount = visit.cargoManifests?.length || 0
          const arrivalDate = formatDate(visit.estimatedArrival)
          const departureDate = formatDate(visit.estimatedDeparture)

          let detailsText = `${t('port3d.vessel.imo')}: ${visit.imoNumber}\n`
          detailsText += `${t('port3d.vessel.dock')}: ${dock.name}\n`
          detailsText += `${t('port3d.vessel.crew')}: ${t('port3d.vessel.crewMembers', { count: crewCount })}\n`
          detailsText += `${t('port3d.vessel.cargo')}: ${t('port3d.vessel.cargoManifests', { count: cargoCount })}`

          const translatedStatus = t(`port3d.vessel.status.${visit.status}`, visit.status)
          const translatedOperationalStatus = visit.operationalStatus 
            ? t(`port3d.vessel.operationalStatus.${visit.operationalStatus}`, visit.operationalStatus)
            : undefined

          registerInteractive(vesselModel.object, {
            title: t('port3d.vessel.title', { id: visit.id }),
            subtitle: `${visit.imoNumber} • ${translatedStatus}`,
            details: detailsText,
            restrictedInfo: {
              status: translatedOperationalStatus || translatedStatus,
              eta: arrivalDate,
              etd: departureDate,
              operations: cargoCount > 0 ? t('port3d.vessel.cargoOperations', { count: cargoCount }) : undefined,
            },
          }, vesselModel.onHover)
        }

        // NOTE: per request, only show approved vessel visits arriving today as dock placeholders.
        // Skip rendering the generic `portData.vessels` placeholders to avoid duplicates or unrelated mock vessels.

        // ========================================
        // PERIODIC DATA REFRESH FOR OPERATIONAL STATUS
        // ========================================
        const REFRESH_INTERVAL = 30000 // 30 seconds

        const refreshVesselStatus = async () => {
          try {
            const visits = await vesselVisitContainer.getAllVesselVisitsUseCase().execute()
            
            // Update operational status for each vessel in the scene
            visits.forEach((visit: any) => {
              if (visit.status !== 'Approved') return
              
              scene.traverse((object) => {
                if (object.userData.vesselVisitId === visit.id) {
                  const vesselInstance = object.userData.vesselModelInstance as VesselModelInstance
                  if (vesselInstance?.setOperationalStatus && visit.operationalStatus) {
                    vesselInstance.setOperationalStatus(visit.operationalStatus)
                    console.debug(`[Port3DView] Updated vessel ${visit.id} status to ${visit.operationalStatus}`)
                  }
                  
                  // Update tooltip info if this vessel is currently selected
                  if (selectedObject === object && interactionMap.has(object)) {
                    const translatedOperationalStatus = t(`port3d.vessel.operationalStatus.${visit.operationalStatus}`, visit.operationalStatus)
                    const existingInfo = interactionMap.get(object)
                    if (existingInfo && existingInfo.info.restrictedInfo) {
                      existingInfo.info.restrictedInfo.status = translatedOperationalStatus
                      // Update the displayed info if it's currently selected
                      if (selectedInfoRef.current) {
                        selectedInfoRef.current(existingInfo.info)
                      }
                    }
                  }
                }
              })
            })
          } catch (err) {
            console.warn('[Port3DView] Failed to refresh vessel status:', err)
          }
        }

        // Set up periodic refresh
        const refreshInterval = setInterval(refreshVesselStatus, REFRESH_INTERVAL)
        
        // Cleanup function will be called when component unmounts
        return () => {
          clearInterval(refreshInterval)
        }
      })()

    // ========================================
    // INTERACTION SYSTEM (HOVER & RAYCASTING)
    // ========================================

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let hoveredObject: THREE.Object3D | null = null

    const findInteractiveParent = (object: THREE.Object3D | null): THREE.Object3D | null => {
      let current: THREE.Object3D | null = object
      while (current) {
        if (interactionMap.has(current)) {
          return current
        }
        current = current.parent
      }
      return null
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!rendererRef.current) {
        return
      }
      const bounds = rendererRef.current.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const intersections = raycaster.intersectObjects(interactiveObjects, true)
      const candidate = intersections.length ? findInteractiveParent(intersections[0].object) : null
      if (candidate !== hoveredObject) {
        if (hoveredObject) {
          interactionMap.get(hoveredObject)?.onHover?.(false)
        }
        hoveredObject = candidate
        if (hoveredObject) {
          const interaction = interactionMap.get(hoveredObject)
          interaction?.onHover?.(true)
        }
      }
    }

    const handlePointerLeave = () => {
      if (hoveredObject) {
        interactionMap.get(hoveredObject)?.onHover?.(false)
        hoveredObject = null
      }
    }

    // Use ResizeObserver to handle container size changes (sidebar open/close)
    const resizeObserver = new ResizeObserver((entries) => {
      if (!rendererRef.current) return

      for (const entry of entries) {
        const { width, height } = entry.contentRect
        if (width === 0 || height === 0) continue

        camera.aspect = width / height
        camera.updateProjectionMatrix()
        rendererRef.current.setSize(width, height)
      }
    })

    resizeObserver.observe(container)

    renderer.domElement.addEventListener('pointermove', handlePointerMove)
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave)

    const handlePointerDown = (event: PointerEvent) => {
      console.log('[Port3DView] ===== CLICK DETECTED =====')
      console.log('[Port3DView] Mouse button:', event.button)
      console.log('[Port3DView] Interactive objects count:', interactiveObjects.length)
      
      if (event.button !== 0) {
        console.log('[Port3DView] Not left click, ignoring')
        return // Only left click
      }

      // Re-use current pointer position from handlePointerMove if available, or update it
      const bounds = renderer.domElement.getBoundingClientRect()
      const x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      const y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1

      console.log('[Port3DView] Click coordinates:', { x, y })
      console.log('[Port3DView] Camera position:', camera.position)

      const clickRaycaster = new THREE.Raycaster()
      clickRaycaster.setFromCamera(new THREE.Vector2(x, y), camera)

      const intersections = clickRaycaster.intersectObjects(interactiveObjects, true)
      console.log('[Port3DView] Intersections found:', intersections.length)
      if (intersections.length > 0) {
        console.log('[Port3DView] First intersection:', intersections[0].object.name || 'unnamed', intersections[0])
      }
      
      const clicked = intersections.length ? findInteractiveParent(intersections[0].object) : null
      console.log('[Port3DView] Clicked object:', clicked ? (clicked.name || 'unnamed') : 'NULL')

      if (clicked) {
        selectedObject = clicked
        selectionHelper.setFromObject(clicked)
        selectionHelper.visible = true

        // Set selection info from interactionMap
        const interactionData = interactionMap.get(clicked)
        if (interactionData) {
          selectedInfoRef.current(interactionData.info)
        }

        // Calculate new focus point (center of object)
        const center = new THREE.Vector3()
        selectionHelper.geometry.computeBoundingBox()
        const box = new THREE.Box3().setFromObject(clicked)
        box.getCenter(center)

        // Setup camera animation
        // We want to move the controls target to the new center
        // And move the camera closer to zoom in on the selected object
        const currentTarget = controls.target.clone()
        const delta = new THREE.Vector3().subVectors(center, currentTarget)

        // Calculate zoomed-in camera position
        const directionToCenter = new THREE.Vector3().subVectors(center, camera.position).normalize()
        const currentDistance = camera.position.distanceTo(center)
        const zoomDistance = Math.max(35, currentDistance * 0.35) // Zoom to 35% closer, min 35 units
        const newCamPos = center.clone().sub(directionToCenter.multiplyScalar(zoomDistance))

        targetCameraFocus = center
        targetCameraPos = newCamPos
        
        // User Story 4.2.5: Activate dynamic spotlight on selected element
        selectionSpotlight.visible = true
        selectionSpotlight.target.position.copy(center)
        selectionSpotlight.target.updateMatrixWorld()
        
        console.log('[Port3DView] ✨ SPOTLIGHT ACTIVATED ✨')
        console.log('[Port3DView] Selected:', clicked.name || 'unnamed object')
        console.log('[Port3DView] Target position:', center)
      } else {
        // Deselect if clicking on empty space
        selectedObject = null
        selectionHelper.visible = false
        selectedInfoRef.current(null)

        // User Story 4.2.5: Deactivate spotlight when nothing is selected
        selectionSpotlight.visible = false
        console.log('[Port3DView] 🌑 SPOTLIGHT DEACTIVATED')

        // Reset camera to center (0, 0, 0)
        const defaultCenter = new THREE.Vector3(0, 0, 0)
        const currentTarget = controls.target.clone()
        const delta = new THREE.Vector3().subVectors(defaultCenter, currentTarget)

        targetCameraFocus = defaultCenter
        targetCameraPos = camera.position.clone().add(delta)
      }
    }
    renderer.domElement.addEventListener('pointerdown', handlePointerDown)

    const clock = new THREE.Clock()
    let frameId = 0

    const animate = () => {
      const elapsed = clock.getElapsedTime()
      updatables.forEach(fn => fn(elapsed))

      // Camera Animation
      if (targetCameraFocus && targetCameraPos) {
        const factor = 0.05

        // Interpolate target
        const distTarget = controls.target.distanceTo(targetCameraFocus)
        controls.target.lerp(targetCameraFocus, factor)

        // Interpolate position
        camera.position.lerp(targetCameraPos, factor)

        // Stop animation when close enough
        if (distTarget < 0.1) {
          targetCameraFocus = null
          targetCameraPos = null
        }
      }

      // ========================================
      // User Story 4.2.5: Update spotlight to follow camera and illuminate selected element
      // ========================================
      if (selectionSpotlight.visible && selectedObject) {
        // Position spotlight from camera's perspective
        // Place it slightly above and in front of the camera for optimal illumination
        const cameraDirection = new THREE.Vector3()
        camera.getWorldDirection(cameraDirection)
        
        // Position the spotlight at the camera position
        selectionSpotlight.position.copy(camera.position)
        
        // Move it slightly in the direction the camera is facing (5 units forward)
        const offset = cameraDirection.clone().multiplyScalar(5)
        selectionSpotlight.position.add(offset)
        
        // Dim the scene lights to make spotlight more dramatic and visible
        // Use smooth interpolation to avoid sudden changes
        const dimFactor = 0.08 // Smooth transition speed
        ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, originalLightIntensities.ambient * 0.2, dimFactor)
        hemisphereLight.intensity = THREE.MathUtils.lerp(hemisphereLight.intensity, originalLightIntensities.hemisphere * 0.2, dimFactor)
        sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, originalLightIntensities.sun * 0.3, dimFactor)
        fillLight.intensity = THREE.MathUtils.lerp(fillLight.intensity, originalLightIntensities.fill * 0.2, dimFactor)
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, originalLightIntensities.rim * 0.2, dimFactor)
        
        // Also dim the sky to make spotlight more visible
        sky.material.uniforms.turbidity.value = THREE.MathUtils.lerp(sky.material.uniforms.turbidity.value, 20, dimFactor)
        sky.material.uniforms.rayleigh.value = THREE.MathUtils.lerp(sky.material.uniforms.rayleigh.value, 0.5, dimFactor)
      } else {
        // Restore original light intensities when spotlight is off
        const restoreFactor = 0.08
        ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, originalLightIntensities.ambient, restoreFactor)
        hemisphereLight.intensity = THREE.MathUtils.lerp(hemisphereLight.intensity, originalLightIntensities.hemisphere, restoreFactor)
        sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, originalLightIntensities.sun, restoreFactor)
        fillLight.intensity = THREE.MathUtils.lerp(fillLight.intensity, originalLightIntensities.fill, restoreFactor)
        rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, originalLightIntensities.rim, restoreFactor)
        
        // Restore sky to original brightness
        sky.material.uniforms.turbidity.value = THREE.MathUtils.lerp(sky.material.uniforms.turbidity.value, 10, restoreFactor)
        sky.material.uniforms.rayleigh.value = THREE.MathUtils.lerp(sky.material.uniforms.rayleigh.value, 2, restoreFactor)
      }

      controls.update()
      renderer.render(scene, camera)
      frameId = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      cancelAnimationFrame(frameId)
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave)
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      resizeObserver.disconnect()
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
      rendererRef.current = null
    }
  }, [portData])

  if (loading) {
    return <LoadingFallback />
  }
  if (error || !portData) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-white">
        <div className="text-center">
          <p className="text-red-500 text-xl mb-4">Warning: {error || 'Failed to load data'}</p>
          <button onClick={() => window.location.reload()} className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">Retry</button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full relative">
      <div ref={containerRef} className="w-full h-[700px] bg-gradient-to-b from-sky-400 to-sky-200" role="presentation" />

      {/* Compact overview panel with port statistics */}
      <div className="absolute top-4 right-4 w-[220px] bg-slate-900/90 backdrop-blur-sm border border-slate-700/50 rounded-lg shadow-2xl text-white p-3" role="region" aria-label="Port overview panel">
        <h2 className="text-sm font-bold mb-2 text-sky-300 uppercase tracking-wide">{t('port3d.overview.title')}</h2>
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-300">🚢 {t('port3d.overview.docks')}</span>
            <span className="font-bold text-white bg-slate-700/50 px-2 py-0.5 rounded">{portData.docks.length}</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-300">🏭 {t('port3d.overview.storageAreas')}</span>
            <span className="font-bold text-white bg-slate-700/50 px-2 py-0.5 rounded">{portData.warehouses.length}</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-300">⚙️ {t('port3d.overview.resources')}</span>
            <span className="font-bold text-white bg-slate-700/50 px-2 py-0.5 rounded">{resourcesCount}</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span className="text-slate-300">⛴️ {t('port3d.overview.activeVessels')}</span>
            <span className="font-bold text-white bg-slate-700/50 px-2 py-0.5 rounded">{approvedVesselsCount}</span>
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-slate-700/50 text-[10px] text-slate-400 space-y-0.5">
          <p>🖱️ {t('port3d.controls.rotate')}</p>
          <p>🔍 {t('port3d.controls.zoom')}</p>
          <p>👆 {t('port3d.controls.click')}</p>
        </div>
      </div>

      {/* Vessel Status Legend - bottom right corner */}
      {approvedVesselsCount > 0 && canViewRestrictedInfo && (
        <div className="absolute bottom-4 right-4 w-[280px] bg-slate-900/90 backdrop-blur-sm border border-slate-700/50 rounded-lg shadow-2xl text-white p-3" role="region" aria-label="Vessel status legend">
          <h3 className="text-sm font-bold mb-2 text-sky-300 uppercase tracking-wide">
            {t('port3d.vessel.statusLegend.title')}
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#FFA500] shadow-lg" style={{ boxShadow: '0 0 10px #FFA500' }}></div>
              <span className="text-slate-200">{t('port3d.vessel.statusLegend.orange')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#4CAF50] shadow-lg" style={{ boxShadow: '0 0 10px #4CAF50' }}></div>
              <span className="text-slate-200">{t('port3d.vessel.statusLegend.green')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#2196F3] shadow-lg" style={{ boxShadow: '0 0 10px #2196F3' }}></div>
              <span className="text-slate-200">{t('port3d.vessel.statusLegend.blue')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#9E9E9E] shadow-lg" style={{ boxShadow: '0 0 8px #9E9E9E' }}></div>
              <span className="text-slate-200">{t('port3d.vessel.statusLegend.gray')}</span>
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-700/50 text-[10px] text-slate-400">
            <p>💡 Status updates every 30 seconds</p>
          </div>
        </div>
      )}

      {/* Information Overlay - shown when an object is selected */}
      {selectedInfo && (
        <div
          className="absolute top-4 left-4 w-[320px] bg-gradient-to-br from-slate-900/95 to-slate-800/95 text-white px-5 py-4 rounded-xl border-2 border-cyan-500/70 shadow-2xl backdrop-blur-sm pointer-events-none"
          role="region"
          aria-label="Information overlay"
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">ℹ️</span>
            <h3 className="text-sm font-bold text-cyan-300 uppercase tracking-wide">{t('port3d.infoOverlay.title')}</h3>
          </div>

          {/* General Information - Always visible */}
          <div className="space-y-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-cyan-400 bg-cyan-900/40 px-2 py-1 rounded">
                {selectedInfo.subtitle}
              </span>
            </div>
            <p className="text-lg font-bold text-white">{selectedInfo.title}</p>
            {selectedInfo.details && (
              <div className="text-sm text-slate-200 font-mono whitespace-pre-line leading-relaxed">
                {selectedInfo.details}
              </div>
            )}
          </div>

          {/* Restricted Information - Only visible to Port Authorities and Logistics Operators */}
          {canViewRestrictedInfo && selectedInfo.restrictedInfo && (
            <div className="border-t border-cyan-500/30 pt-3 mt-3">
              <h4 className="text-xs font-bold text-orange-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                🔒 {t('port3d.infoOverlay.restricted')}
              </h4>
              <div className="space-y-1.5 text-sm">
                {selectedInfo.restrictedInfo.status && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">{t('port3d.infoOverlay.status')}:</span>
                    <span className="text-white font-medium">{selectedInfo.restrictedInfo.status}</span>
                  </div>
                )}
                {selectedInfo.restrictedInfo.eta && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">{t('port3d.infoOverlay.eta')}:</span>
                    <span className="text-white font-medium">{selectedInfo.restrictedInfo.eta}</span>
                  </div>
                )}
                {selectedInfo.restrictedInfo.etd && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">{t('port3d.infoOverlay.etd')}:</span>
                    <span className="text-white font-medium">{selectedInfo.restrictedInfo.etd}</span>
                  </div>
                )}
                {selectedInfo.restrictedInfo.operations && (
                  <div className="flex flex-col">
                    <span className="text-slate-400">{t('port3d.infoOverlay.operations')}:</span>
                    <span className="text-white font-medium whitespace-pre-line">{selectedInfo.restrictedInfo.operations}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-3 pt-2 border-t border-slate-700/50 text-[10px] text-slate-400 text-center">
            {t('port3d.infoOverlay.clickHint')}
          </div>
        </div>
      )}

    </div>
  )
}

export default Port3DView

