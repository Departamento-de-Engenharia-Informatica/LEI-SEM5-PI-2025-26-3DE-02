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
import createDockModel, { DockModelInstance } from './DockModel'
import createWarehouseModel, { WarehouseModelInstance } from './WarehouseModel'
import createVesselModel, { VesselModelInstance } from './VesselModel'
import createPortInfrastructureModel from './PortInfrastructureModel'
import { PortGeometryFactory } from './PortGeometryFactory'
import createResourcePlaceholder from './ResourceModels'
import { resourceContainer } from '@/infrastructure/resource/di/resourceContainer'
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer'
import { Resource } from '@/domain/resource/entities/Resource'
import { PortData } from '@/types/port3d'
import { fetchPortData } from '@/data/portDataService'

const LoadingFallback = () => (
  <div className="flex items-center justify-center h-full bg-gray-900 text-white">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
      <p>Loading 3D Port View...</p>
    </div>
  </div>
)

type HoverInfo = {
  title: string
  subtitle: string
  details?: string
}

type InteractionData = {
  onHover?: (hovered: boolean) => void
  info: HoverInfo
}

// Create a simple 3D representation for a resource
const createResourceModel = (resource: Resource): THREE.Group => {
  const g = new THREE.Group()

  // cheap textured material generator (color map + roughness map)
  const createTexturedMaterial = (colorHex: number, roughness = 0.45) => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = `#${colorHex.toString(16).padStart(6, '0')}`
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    // subtle lines for variation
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

  const resourceType = ((resource.type ?? resource.typeCode ?? resource.kind) ?? '').toString().toLowerCase()
  if (resourceType.includes('crane')) {
    if (((resource.type ?? resource.typeCode ?? resource.kind) ?? '').toString() === 'Crane_Fixed') {
      const legHeight = 10
      const span = 28
      const legThickness = 0.6
      const beamThickness = 0.8
      const legMat = createTexturedMaterial(0x444444, 0.36)
      const beamMat = createTexturedMaterial(0x2f2f2f, 0.42)

      const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(legThickness, legHeight, 0.8), legMat)
      leftLeg.position.set(-span / 2, legHeight / 2, 0)
      leftLeg.castShadow = true
      g.add(leftLeg)

      const rightLeg = leftLeg.clone()
      rightLeg.position.set(span / 2, legHeight / 2, 0)
      g.add(rightLeg)

      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(span + 1, beamThickness, 1.2), beamMat)
      topBeam.position.set(0, legHeight + beamThickness / 2, 0)
      topBeam.castShadow = true
      g.add(topBeam)

      const trolley = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), createTexturedMaterial(0x222222, 0.32))
      trolley.position.set(0, legHeight + 0.2, 0)
      trolley.castShadow = true
      g.add(trolley)

      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.2, 0.15), createTexturedMaterial(0x111111, 0.2))
      hook.position.set(0, legHeight - 1.4, 0)
      g.add(hook)

      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.0), createTexturedMaterial(0x3a3a3a, 0.45))
      cab.position.set(-span / 2 + 1.2, 1.1, 0)
      cab.castShadow = true
      g.add(cab)
    } else {
      const mastHeight = 7
      const mastMat = createTexturedMaterial(0x666666, 0.45)
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.6, mastHeight, 0.6), mastMat)
      mast.position.set(0, mastHeight / 2, 0)
      mast.castShadow = true
      g.add(mast)

      const boomMat = createTexturedMaterial(0x444444, 0.5)
      const boom = new THREE.Mesh(new THREE.BoxGeometry(6, 0.25, 0.25), boomMat)
      boom.position.set(3.0, mastHeight - 0.5, 0)
      boom.castShadow = true
      g.add(boom)

      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), createTexturedMaterial(0x222222, 0.25))
      hook.position.set(5.5, mastHeight - 1.0, 0)
      g.add(hook)
      }
      // scale crane resource for visibility
      g.scale.multiplyScalar(2.5)
  } else if (resourceType.includes('truck')) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 1.2), createTexturedMaterial(0x223344, 0.45))
    cab.position.set(-0.4, 0.35, 0)
    cab.castShadow = true
    g.add(cab)
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.6), createTexturedMaterial(0x333333, 0.6))
    body.position.set(0.5, 0.3, 0)
    body.castShadow = true
    g.add(body)
    } else {
    const mark = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 8), createTexturedMaterial(0xffcc00, 0.6))
    mark.position.set(0, 0.5, 0)
    g.add(mark)
  }
    // safety: if this somehow created a crane via other branches, ensure size
    if (resourceType.includes('crane') && !g.scale.equals(new THREE.Vector3(2.5,2.5,2.5))) {
      g.scale.set(2.5,2.5,2.5)
    }
  g.userData = { resourceId: resource.id, kind: resource.kind }
  return g
}

const Port3DView = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const [portData, setPortData] = useState<PortData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null)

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

    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: false,
      powerPreference: 'high-performance'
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

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#8ec5ff')
    scene.fog = new THREE.Fog(0x8ec5ff, 300, 1200)

    const camera = new THREE.PerspectiveCamera(60, clientWidth / clientHeight, 0.1, 1000)
    camera.position.set(80, 60, 80)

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

    // Sistema de iluminação realista com múltiplas fontes
    // Luz ambiente suave para preencher sombras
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

    const grid = new THREE.GridHelper(800, 32, new THREE.Color('#3b82f6'), new THREE.Color('#6b7280'))
    grid.position.set(0, -0.01, 0)
    scene.add(grid)

    const updatables: Array<(elapsed: number) => void> = []
    const interactiveObjects: THREE.Object3D[] = []
    const interactionMap = new Map<THREE.Object3D, InteractionData>()

    const registerInteractive = (object: THREE.Object3D, info: HoverInfo, onHover?: (hovered: boolean) => void) => {
      interactiveObjects.push(object)
      interactionMap.set(object, { info, onHover })
    }

    // Note: the scene already contains a darker sea floor in PortInfrastructureModel.
    // To avoid having two overlapping sea planes (a lighter inner plane and a darker outer one),
    // we intentionally do not add the shader-based/light sea plane here.

    // Adicionar infraestrutura do porto (chão central)
    const portInfrastructure = createPortInfrastructureModel()
    scene.add(portInfrastructure.object)
    const roads = (portInfrastructure as any).roads || []

    const isOnRoad = (x: number, z: number, margin = 0) => {
      for (const r of roads) {
        if (x >= r.cx - r.halfWidth - margin && x <= r.cx + r.halfWidth + margin && z >= r.cz - r.halfDepth - margin && z <= r.cz + r.halfDepth + margin) return true
      }
      return false
    }

    // Fetch resources (cranes, trucks, etc.) from backend and render them as perimeter placeholders.
    ;(async () => {
      try {
        const resources: Resource[] = await resourceContainer.getAllResourcesUseCase().execute()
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

            const t = ((res.type ?? res.typeCode ?? res.kind) ?? '').toString().toLowerCase()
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

            registerInteractive(model, { title: res.code ?? `Resource ${res.id}`, subtitle: res.kind ?? res.type ?? res.typeCode ?? 'resource', details: res.description }, (h) => {
              model.traverse((o) => {
                if ((o as THREE.Mesh).material) {
                  const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial
                  try { m.emissive = h ? new THREE.Color(0x222222) : new THREE.Color(0x000000) } catch {}
                }
              })
            })
          })
        }
      } catch (err) {
        console.warn('Failed to load resources for 3D view', err)
      }
    })()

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
        subtitle: 'Dock',
        details: `Status: ${dock.status}`,
      }, dockModel.onHover)
    })

    const placedFootprints: Array<{cx:number; cz:number; halfW:number; halfD:number}> = []

    portData.warehouses.forEach((warehouse) => {
      // ensure warehouses are not placed on roads or overlapping existing storage: if overlap detected, nudge outward
      const rectsOverlap = (a: {cx:number; cz:number; halfW:number; halfD:number}, b: {cx:number; cz:number; halfW:number; halfD:number}) => {
        return !(a.cx + a.halfW < b.cx - b.halfW || a.cx - a.halfW > b.cx + b.halfW || a.cz + a.halfD < b.cz - b.halfD || a.cz - a.halfD > b.cz + b.halfD)
      }

      let wx = (warehouse.position && warehouse.position[0]) || 0
      let wz = (warehouse.position && warehouse.position[2]) || 0
      const halfW = ((warehouse.dimensions && warehouse.dimensions[0]) || 0) / 2
      const halfD = ((warehouse.dimensions && warehouse.dimensions[2]) || 0) / 2

      const maxNudge = 80
      let attempts = 0
      const maxAttempts = 30
      while (attempts < maxAttempts) {
        let overlapped = false
        // check against roads
        for (const r of roads) {
          if (rectsOverlap({cx: wx, cz: wz, halfW, halfD}, {cx: r.cx, cz: r.cz, halfW: r.halfWidth, halfD: r.halfDepth})) {
            overlapped = true
            // nudge away along X axis preferentially (try + then -)
            const direction = attempts % 2 === 0 ? 1 : -1
            const nudge = (halfW + r.halfWidth + 2) * (1 + Math.floor(attempts/2)) * direction
            wx += nudge
            break
          }
        }
        if (overlapped) { attempts++; continue }
        // check against already placed storage footprints (so yards/warehouses don't overlap)
        for (const p of placedFootprints) {
          if (rectsOverlap({cx: wx, cz: wz, halfW, halfD}, {cx: p.cx, cz: p.cz, halfW: p.halfW, halfD: p.halfD})) {
            overlapped = true
            const direction = attempts % 4 === 0 ? 1 : attempts % 4 === 1 ? -1 : attempts % 4 === 2 ? 1 : -1
            const nudge = (halfW + p.halfW + 2) * (1 + Math.floor(attempts/3)) * direction
            // alternate nudges on X and Z every other attempt
            if (attempts % 2 === 0) wx += nudge
            else wz += nudge
            break
          }
        }
        if (!overlapped) break
        attempts++
      }
      // apply nudged positions back into warehouse object for rendering
      const finalPos = [wx, warehouse.position[1], wz]
      const subtitle = warehouse.category === 'yard' ? 'Container Yard' : 'Warehouse'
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
      })
      scene.add(warehouseModel.object)
      registerInteractive(warehouseModel.object, {
        title: warehouse.name,
        subtitle,
        details: `Occupancy: ${warehouse.currentLoad}/${warehouse.capacity} ${unitLabel}`,
      }, warehouseModel.onHover)

      // record placed footprint so subsequent warehouses avoid overlapping
      placedFootprints.push({ cx: finalPos[0], cz: finalPos[2], halfW: ((warehouse.dimensions && warehouse.dimensions[0]) || 0) / 2, halfD: ((warehouse.dimensions && warehouse.dimensions[2]) || 0) / 2 })
    })

    // Fetch vessel visits and map approved visits to docks so approved vessels
    // are shown as docked placeholders (prevents loose vessels on map).
    const approvedAtDock = new Map<number, any>()
    ;(async () => {
      try {
        const visits = await vesselVisitContainer.getAllVesselVisitsUseCase().execute()
        // only include visits that are approved and arriving today
        const today = new Date()
        const isSameDay = (dateStr?: string) => {
          if (!dateStr) return false
          const d = new Date(dateStr)
          return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
        }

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
              console.debug('[Port3DView] mapped visit to dock', { visitId: v.id, dockId })
            }
          } catch (err) {
            console.warn('Error resolving vessel visit dock mapping', err, v)
          }
        })

        console.debug('[Port3DView] approvedAtDock entries', Array.from(approvedAtDock.entries()))
      } catch (err) {
        console.warn('Failed to load vessel visits for 3D view', err)
      }

      // First, for each dock, if an approved visit exists assign a vessel placeholder there
      console.debug('[Port3DView] docks list', portData.docks.map((d) => ({ id: d.id, name: d.name, position: d.position })))
      portData.docks.forEach((dock) => {
        console.debug('[Port3DView] checking dock', dock.id, dock.name)
        const visit = approvedAtDock.get(dock.id)
        if (!visit) {
          console.debug('[Port3DView] no approved visit for dock', dock.id)
          return
        }
        console.debug('[Port3DView] approved visit found for dock', dock.id, visit.id)

        // compute vessel placeholder size similar to buildPlaceholderVessels
        const vesselWidth = (dock.dimensions[0] * 0.7) / 2
        const vesselDepth = (dock.dimensions[2] * 0.9) / 2
        const vesselHeight = 10 / 2

        const dockX = dock.position[0]
        const dockZ = dock.position[2]
        let distance = Math.sqrt(dockX * dockX + dockZ * dockZ)
        let dirX = 0
        let dirZ = -1
        if (distance > 1e-3) {
          dirX = dockX / distance
          dirZ = dockZ / distance
        } else {
          distance = Math.max(distance, 1)
        }

        const dockDepth = dock.dimensions[2]
        const clearance = 6
        const offset = dockDepth / 2 + vesselDepth / 2 + clearance

        const vesselPos: [number, number, number] = [dockX + dirX * offset, vesselHeight / 2, dockZ + dirZ * offset]

        const vesselModel: VesselModelInstance = createVesselModel({
          position: vesselPos,
          dimensions: [vesselWidth, vesselHeight, vesselDepth],
          color: '#4169E1',
          label: `VV ${visit.id} (${visit.imoNumber ?? 'IMO'})`,
          type: 'container',
          isDockedAt: dock.name,
        })
        // give the object a readable name for debugging and ensure it's visible
        vesselModel.object.name = `VV_${visit.id}_dock_${dock.id}`
        vesselModel.object.visible = true
        scene.add(vesselModel.object)
        console.debug('[Port3DView] added vessel model to scene', vesselModel.object.name, vesselPos)
        if (vesselModel.update) updatables.push(vesselModel.update)
        registerInteractive(vesselModel.object, {
          title: vesselModel.object.name || `Vessel ${visit.id}`,
          subtitle: 'Vessel (approved visit)',
          details: `Visit: ${visit.id} – Dock ${dock.id}`,
        }, vesselModel.onHover)
      })

      // NOTE: per request, only show approved vessel visits arriving today as dock placeholders.
      // Skip rendering the generic `portData.vessels` placeholders to avoid duplicates or unrelated mock vessels.
    })()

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
          setHoverInfo(interaction?.info ?? null)
        } else {
          setHoverInfo(null)
        }
      }
    }

    const handlePointerLeave = () => {
      if (hoveredObject) {
        interactionMap.get(hoveredObject)?.onHover?.(false)
        hoveredObject = null
      }
      setHoverInfo(null)
    }

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current) {
        return
      }
      const { clientWidth: width, clientHeight: height } = containerRef.current
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      rendererRef.current.setSize(width, height)
    }

    renderer.domElement.addEventListener('pointermove', handlePointerMove)
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave)
    window.addEventListener('resize', handleResize)

    const clock = new THREE.Clock()
    let frameId = 0

    const animate = () => {
      const elapsed = clock.getElapsedTime()
      updatables.forEach((updateFn) => updateFn(elapsed))
      controls.update()
      renderer.render(scene, camera)
      frameId = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      cancelAnimationFrame(frameId)
      renderer.domElement.removeEventListener('pointermove', handlePointerMove)
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('resize', handleResize)
      controls.dispose()
      renderer.dispose()
      container.removeChild(renderer.domElement)
      rendererRef.current = null
      setHoverInfo(null)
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
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full relative">
      <div
        ref={containerRef}
        className="w-full h-[700px] bg-gradient-to-b from-sky-400 to-sky-200"
        role="presentation"
      />

      <div
        className="absolute top-4 right-4 w-[360px] bg-white/6 backdrop-blur-md border border-white/10 rounded-2xl shadow-lg text-white p-4"
        style={{ backdropFilter: 'blur(6px)' }}
        role="region"
        aria-label="Port overview panel"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm uppercase tracking-wider text-gray-200 font-semibold">Port Overview</h4>
            <p className="text-xs text-gray-300 mt-1">Controls / Stats / Legend</p>
          </div>
          <div className="text-xs text-gray-400">3D</div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="space-y-3">
            <div className="bg-black bg-opacity-25 p-2 rounded-lg">
              <h5 className="text-xs text-gray-200 font-medium">Controls</h5>
              <dl className="mt-2 text-xs text-gray-300 space-y-1">
                <div className="flex justify-between"><dt>Orbit</dt><dd className="font-medium">Right click + drag</dd></div>
                <div className="flex justify-between"><dt>Zoom</dt><dd className="font-medium">Mouse wheel</dd></div>
                <div className="flex justify-between"><dt>Hover</dt><dd className="font-medium">Show details</dd></div>
              </dl>
            </div>

            <div className="bg-black bg-opacity-25 p-2 rounded-lg">
              <h5 className="text-xs text-gray-200 font-medium">Port Statistics</h5>
              <div className="mt-2 text-xs text-gray-300 space-y-1">
                <div className="flex justify-between"><span>Vessels</span><span className="font-medium">{portData.vessels.length}</span></div>
                <div className="flex justify-between"><span>Docks</span><span className="font-medium">{portData.docks.length}</span></div>
                <div className="flex justify-between"><span>Warehouses</span><span className="font-medium">{portData.warehouses.length}</span></div>
                <div className="flex justify-between"><span>Available</span><span className="font-medium">{portData.docks.filter((d) => d.status === 'available').length}</span></div>
              </div>
            </div>
          </div>

          <div className="bg-black bg-opacity-25 p-2 rounded-lg">
            <h5 className="text-xs text-gray-200 font-medium">Legend</h5>
            <div className="mt-2 text-xs text-gray-300 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-block w-3 h-3 rounded-full bg-green-500" aria-hidden></span>
                  <span>Available</span>
                </div>
                <span className="text-[11px] text-gray-200">Low load</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-block w-3 h-3 rounded-full bg-amber-500" aria-hidden></span>
                  <span>Occupied</span>
                </div>
                <span className="text-[11px] text-gray-200">Medium load</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-block w-3 h-3 rounded-full bg-red-500" aria-hidden></span>
                  <span>Maintenance</span>
                </div>
                <span className="text-[11px] text-gray-200">High load</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {hoverInfo && (
        <div className="absolute bottom-6 left-6 bg-slate-900/80 text-white px-4 py-3 rounded-xl border border-white/10 shadow-lg backdrop-blur">
          <p className="text-sm uppercase tracking-wide text-sky-300">{hoverInfo.subtitle}</p>
          <p className="text-lg font-semibold">{hoverInfo.title}</p>
          {hoverInfo.details && <p className="text-sm text-gray-200">{hoverInfo.details}</p>}
        </div>
      )}
    </div>
  )
}

export default Port3DView
