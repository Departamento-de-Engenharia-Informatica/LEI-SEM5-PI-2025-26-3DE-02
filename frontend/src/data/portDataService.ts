import { PortData } from '@/types/port3d'
import type { Dock as DomainDock } from '@/domain/dock/entities/Dock'
import type { StorageArea } from '@/domain/storage-area/entities/StorageArea'
import { dockContainer } from '@/infrastructure/dock/di/dockContainer'
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer'
import { mockPortData } from '@/data/mockPortData'

const DEFAULT_SEA_DIMENSIONS: [number, number] = [800, 600]
const DOCK_STATUS_SEQUENCE: Array<'available' | 'occupied' | 'maintenance'> = ['available', 'occupied', 'maintenance']
const STORAGE_GRID_COLUMNS = 3
const STORAGE_GRID_GAP = 28
const STORAGE_GRID_ORIGIN: [number, number] = [-80, -40]
const SEA_LEVEL = 0

type DockLookup = Map<number, PortData['docks'][number]>

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const buildDockFromApi = (dock: DomainDock, index: number): PortData['docks'][number] => {
  const height = 1.2
  const length = dock.length ?? 30
  const depth = dock.depth ?? 18
  const width = Math.max(25, length * 0.25)
  const thickness = Math.max(12, depth * 0.6)
  const positionX = Number.isFinite(dock.x) ? dock.x : index * 40 - 50
  const positionZ = Number.isFinite(dock.y) ? dock.y : -40 + (index % 4) * 25 // backend uses X/Y for ground plane
  const verticalOffset = Number.isFinite(dock.z) ? dock.z : SEA_LEVEL
  const positionY = height / 2 + verticalOffset
  const status = DOCK_STATUS_SEQUENCE[index % DOCK_STATUS_SEQUENCE.length]

  return {
    id: dock.id ? `dock-${dock.id}` : `dock-${index + 1}`,
    name: dock.name ?? `Dock ${index + 1}`,
    position: [positionX, positionY, positionZ],
    dimensions: [width, height, thickness],
    color: '#8B7355',
    status,
  }
}

const convertDocks = (backendDocks: DomainDock[]) => {
  const dockLookup: DockLookup = new Map()
  const docks = backendDocks.map((dock, index) => {
    const converted = buildDockFromApi(dock, index)
    if (dock.id != null) {
      dockLookup.set(dock.id, converted)
    }
    return converted
  })
  return { docks, dockLookup }
}

const computeStorageDimensions = (area: StorageArea): [number, number, number] => {
  const capacity = area.maxCapacityTEU ?? 600
  const footprint = clamp(capacity / 200, 12, 28)
  const height = area.type === 'Yard' ? 5 : 10
  const depth = area.type === 'Yard' ? footprint * 1.2 : footprint
  return [footprint, height, depth]
}

const computeStoragePosition = (
  area: StorageArea,
  index: number,
  dockLookup: DockLookup,
  dimensions: [number, number, number]
): [number, number, number] => {
  const [width, height, depth] = dimensions
  const anchorDockId = area.associatedDocks?.[0]
  const anchorDock = anchorDockId != null ? dockLookup.get(anchorDockId) : undefined

  if (anchorDock) {
    const lateralOffset = anchorDock.dimensions[0] / 2 + width / 2 + 8
    const depthOffset = anchorDock.dimensions[2] / 2 + depth / 2 + 6
    const direction = index % 2 === 0 ? 1 : -1
    return [
      anchorDock.position[0] + lateralOffset,
      height / 2,
      anchorDock.position[2] + direction * depthOffset,
    ]
  }

  const row = Math.floor(index / STORAGE_GRID_COLUMNS)
  const col = index % STORAGE_GRID_COLUMNS
  const baseX = STORAGE_GRID_ORIGIN[0] + col * STORAGE_GRID_GAP
  const baseZ = STORAGE_GRID_ORIGIN[1] + row * STORAGE_GRID_GAP
  return [baseX, height / 2, baseZ]
}

const convertStorageAreas = (storageAreas: StorageArea[], dockLookup: DockLookup): PortData['warehouses'] =>
  storageAreas.map((area, index) => {
    const dimensions = computeStorageDimensions(area)
    const position = computeStoragePosition(area, index, dockLookup, dimensions)
    return {
      id: area.id ?? `storage-${index + 1}`,
      name: area.location || `${area.type} ${index + 1}`,
      position,
      dimensions,
      color: area.type === 'Yard' ? '#3B82F6' : '#D2691E',
      capacity: area.maxCapacityTEU ?? 0,
      currentLoad: area.currentOccupancyTEU ?? 0,
      category: area.type === 'Yard' ? 'yard' : 'warehouse',
    }
  })

const computeSeaDimensions = (docks: PortData['docks']): [number, number] => {
  if (!docks.length) {
    return DEFAULT_SEA_DIMENSIONS
  }

  const xs = docks.map((dock) => dock.position[0])
  const zs = docks.map((dock) => dock.position[2])
  const width = Math.max(DEFAULT_SEA_DIMENSIONS[0], Math.ceil(Math.max(...xs) - Math.min(...xs) + 200))
  const depth = Math.max(DEFAULT_SEA_DIMENSIONS[1], Math.ceil(Math.max(...zs) - Math.min(...zs) + 200))
  return [width, depth]
}

const buildPlaceholderVessels = (docks: PortData['docks']): PortData['vessels'] =>
  docks.slice(0, 3).map((dock, idx) => ({
    id: `vessel-${idx + 1}`,
    name: `Docked Vessel ${idx + 1}`,
    position: [dock.position[0] + dock.dimensions[0] / 2 + 6, dock.position[1] + 3, dock.position[2]],
    dimensions: [dock.dimensions[0] * 0.6, 6, dock.dimensions[2] * 0.6],
    color: ['#4169E1', '#DC143C', '#228B22'][idx % 3],
    type: idx % 2 === 0 ? 'cargo' : 'container',
    dockId: dock.id,
  }))

const buildPortDataFromApi = (backendDocks: DomainDock[], storageAreas: StorageArea[]): PortData => {
  const { docks, dockLookup } = convertDocks(backendDocks)
  const warehouses = convertStorageAreas(storageAreas, dockLookup)
  const seaDimensions = computeSeaDimensions(docks)
  const vessels = buildPlaceholderVessels(docks)

  return {
    docks,
    warehouses,
    vessels,
    seaDimensions,
  }
}

export const fetchPortData = async (): Promise<PortData> => {
  try {
    const [docks, storageAreas] = await Promise.all([
      dockContainer.getAllDocksUseCase().execute(),
      storageAreaContainer.getAllStorageAreasUseCase().execute(),
    ])

    if ((!docks || docks.length === 0) && (!storageAreas || storageAreas.length === 0)) {
      return mockPortData
    }

    return buildPortDataFromApi(docks, storageAreas)
  } catch (error) {
    console.error('Failed to fetch port layout from backend. Falling back to mock data.', error)
    return mockPortData
  }
}
