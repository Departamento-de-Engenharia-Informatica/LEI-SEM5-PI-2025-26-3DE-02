/**
 * Componente Port3DView - VisualizaÃ§Ã£o 3D completa do porto
 * Sprint B - User Story 3.3.1
 * 
 * Este componente integra todos os elementos 3D (mar, docas, armazÃ©ns, navios)
 * e fornece controles de cÃ¢mara interativos para navegaÃ§Ã£o.
 */

import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Sky, Grid } from '@react-three/drei'
import SeaPlane from './SeaPlane'
import DockModel from './DockModel'
import WarehouseModel from './WarehouseModel'
import VesselModel from './VesselModel'
import { PortData } from '@/types/port3d'
import { fetchPortData } from '@/data/mockPortData'

/**
 * Componente de loading enquanto os modelos 3D carregam
 */
const LoadingFallback = () => (
  <div className="flex items-center justify-center h-full bg-gray-900 text-white">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
      <p>Loading 3D Port View...</p>
    </div>
  </div>
)

/**
 * Componente interno com a cena 3D
 */
const PortScene = ({ portData }: { portData: PortData }) => {
  return (
    <>
      {/* CÃ¢mara com posiÃ§Ã£o inicial */}
      <PerspectiveCamera makeDefault position={[80, 60, 80]} fov={60} />

      {/* Controles de Ã³rbita (rotaÃ§Ã£o, zoom, pan) */}
      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        minDistance={30}
        maxDistance={200}
        maxPolarAngle={Math.PI / 2.1}
        target={[0, 0, 0]}
      />

      {/* IluminaÃ§Ã£o */}
      {/* Luz ambiente para iluminaÃ§Ã£o base */}
      <ambientLight intensity={0.4} />
      
      {/* Luz direcional simulando o sol */}
      <directionalLight
        position={[50, 50, 25]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
      />

      {/* Luz hemisfÃ©rica para transiÃ§Ã£o cÃ©u-terra */}
      <hemisphereLight args={['#87CEEB', '#654321', 0.3]} />

      {/* Luz pontual adicional para realce */}
      <pointLight position={[0, 30, 0]} intensity={0.5} distance={150} />

      {/* CÃ©u */}
      <Sky 
        distance={450000} 
        sunPosition={[100, 20, 100]} 
        inclination={0.6} 
        azimuth={0.25} 
      />

      {/* Grade de referÃªncia (opcional, Ãºtil para desenvolvimento) */}
      <Grid
        args={[200, 200]}
        cellSize={10}
        cellThickness={0.5}
        cellColor="#6b7280"
        sectionSize={50}
        sectionThickness={1}
        sectionColor="#3b82f6"
        fadeDistance={200}
        fadeStrength={1}
        followCamera={false}
        position={[0, -0.01, 0]}
      />

      {/* Plano do mar */}
      <SeaPlane width={portData.seaDimensions[0]} depth={portData.seaDimensions[1]} />

      {/* Renderizar todas as docas */}
      {portData.docks.map((dock) => (
        <DockModel
          key={dock.id}
          position={dock.position}
          dimensions={dock.dimensions}
          color={dock.color}
          label={dock.name}
          status={dock.status}
        />
      ))}

      {/* Renderizar todos os armazÃ©ns */}
      {portData.warehouses.map((warehouse) => (
        <WarehouseModel
          key={warehouse.id}
          position={warehouse.position}
          dimensions={warehouse.dimensions}
          color={warehouse.color}
          label={warehouse.name}
          capacity={warehouse.capacity}
          currentLoad={warehouse.currentLoad}
        />
      ))}

      {/* Renderizar todos os navios */}
      {portData.vessels.map((vessel) => (
        <VesselModel
          key={vessel.id}
          position={vessel.position}
          dimensions={vessel.dimensions}
          color={vessel.color}
          label={vessel.name}
          type={vessel.type}
          isDockedAt={vessel.dockId}
        />
      ))}
    </>
  )
}

/**
 * Componente principal de visualizaÃ§Ã£o 3D do porto
 */
const Port3DView = () => {
  const [portData, setPortData] = useState<PortData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Carregar dados do porto ao montar o componente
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

  // Estado de loading
  if (loading) {
    return <LoadingFallback />
  }

  // Estado de erro
  if (error || !portData) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-white">
        <div className="text-center">
          <p className="text-red-500 text-xl mb-4">âš ï¸ {error || 'Failed to load data'}</p>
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
      {/* Canvas 3D */}
      <Canvas
        shadows
        style={{ width: '100%', height: '700px' }}
        className="bg-gradient-to-b from-sky-400 to-sky-200 w-full"
        gl={{ antialias: true, alpha: false }}
      >
        <Suspense fallback={null}>
          <PortScene portData={portData} />
        </Suspense>
      </Canvas>

      {/* Unified frosted-glass control panel (Controls / Statistics / Legend) */}
      <div
        className="absolute top-4 right-4 w-[360px] bg-white/6 backdrop-blur-md border border-white/10 rounded-2xl shadow-lg text-white p-4"
        style={{ backdropFilter: 'blur(6px)' }}
        role="region"
        aria-label="Port overview panel"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm uppercase tracking-wider text-gray-200 font-semibold">Port Overview</h4>
            <p className="text-xs text-gray-300 mt-1">Controls Â· Stats Â· Legend</p>
          </div>
          <div className="text-xs text-gray-400">3D</div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          {/* Left column: Controls + Stats */}
          <div className="space-y-3">
            <div className="bg-black bg-opacity-25 p-2 rounded-lg">
              <h5 className="text-xs text-gray-200 font-medium">Controls</h5>
              <dl className="mt-2 text-xs text-gray-300 space-y-1">
                <div className="flex justify-between"><dt>Rotate</dt><dd className="font-medium">Left click + drag</dd></div>
                <div className="flex justify-between"><dt>Pan</dt><dd className="font-medium">Right click + drag</dd></div>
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
                <div className="flex justify-between"><span>Available</span><span className="font-medium">{portData.docks.filter(d => d.status === 'available').length}</span></div>
              </div>
            </div>
          </div>

          {/* Right column: Legend */}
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
    </div>
  )
}

export default Port3DView
