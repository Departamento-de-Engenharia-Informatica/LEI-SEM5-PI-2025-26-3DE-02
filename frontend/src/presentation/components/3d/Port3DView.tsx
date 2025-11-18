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
import createSeaPlane from './SeaPlane'
import createDockModel, { DockModelInstance } from './DockModel'
import createWarehouseModel, { WarehouseModelInstance } from './WarehouseModel'
import createVesselModel, { VesselModelInstance } from './VesselModel'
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

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setSize(clientWidth, clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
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

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    scene.add(ambientLight)

    const sunLight = new THREE.DirectionalLight(0xffffff, 1)
    sunLight.position.set(50, 50, 25)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.set(2048, 2048)
    const shadowCam = sunLight.shadow.camera as THREE.OrthographicCamera
    const shadowRange = 120
    shadowCam.left = -shadowRange
    shadowCam.right = shadowRange
    shadowCam.top = shadowRange
    shadowCam.bottom = -shadowRange
    scene.add(sunLight)

    const hemisphereLight = new THREE.HemisphereLight('#87CEEB', '#654321', 0.3)
    scene.add(hemisphereLight)

    const accentLight = new THREE.PointLight('#ffffff', 0.5, 150)
    accentLight.position.set(0, 30, 0)
    scene.add(accentLight)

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

    const seaPlane = createSeaPlane({ width: portData.seaDimensions[0], depth: portData.seaDimensions[1] })
    scene.add(seaPlane.mesh)
    updatables.push(seaPlane.update)

    portData.docks.forEach((dock) => {
      const dockModel: DockModelInstance = createDockModel({
        position: dock.position,
        dimensions: dock.dimensions,
        color: dock.color,
        label: dock.name,
        status: dock.status,
      })
      scene.add(dockModel.object)
      registerInteractive(dockModel.object, {
        title: dock.name,
        subtitle: 'Dock',
        details: `Status: ${dock.status}`,
      }, dockModel.onHover)
    })

    portData.warehouses.forEach((warehouse) => {
      const subtitle = warehouse.category === 'yard' ? 'Container Yard' : 'Warehouse'
      const unitLabel = warehouse.category ? 'TEU' : 't'
      const warehouseModel: WarehouseModelInstance = createWarehouseModel({
        position: warehouse.position,
        dimensions: warehouse.dimensions,
        color: warehouse.color,
        label: warehouse.name,
        capacity: warehouse.capacity,
        currentLoad: warehouse.currentLoad,
        unitLabel,
      })
      scene.add(warehouseModel.object)
      registerInteractive(warehouseModel.object, {
        title: warehouse.name,
        subtitle,
        details: `Occupancy: ${warehouse.currentLoad}/${warehouse.capacity} ${unitLabel}`,
      }, warehouseModel.onHover)
    })

    portData.vessels.forEach((vessel) => {
      const vesselModel: VesselModelInstance = createVesselModel({
        position: vessel.position,
        dimensions: vessel.dimensions,
        color: vessel.color,
        label: vessel.name,
        type: vessel.type,
        isDockedAt: vessel.dockId,
      })
      scene.add(vesselModel.object)
      if (vesselModel.update) {
        updatables.push(vesselModel.update)
      }
      registerInteractive(vesselModel.object, {
        title: vessel.name,
        subtitle: 'Vessel',
        details: vessel.dockId ? `Docked at ${vessel.dockId}` : 'Anchored',
      }, vesselModel.onHover)
    })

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
