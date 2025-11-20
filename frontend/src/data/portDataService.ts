import { PortData } from '@/types/port3d'
import type { Dock as DomainDock } from '@/domain/dock/entities/Dock'
import type { StorageArea } from '@/domain/storage-area/entities/StorageArea'
import { dockContainer } from '@/infrastructure/dock/di/dockContainer'
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer'
import { mockPortData } from '@/data/mockPortData'

const DEFAULT_SEA_DIMENSIONS: [number, number] = [1000, 1000]
const DOCK_STATUS_SEQUENCE: Array<'available' | 'occupied' | 'maintenance'> = ['available', 'occupied', 'maintenance']
const STORAGE_GRID_COLUMNS = 3
const STORAGE_GRID_GAP = 28
const STORAGE_GRID_ORIGIN: [number, number] = [-80, -40]
const SEA_LEVEL = 0

type DockLookup = Map<number, PortData['docks'][number]>

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)



const convertDocks = (backendDocks: DomainDock[]) => {
  const dockLookup: DockLookup = new Map()

  // First, compute dimensions for each dock (half sizes already handled in buildDockFromApi)
  const temp = backendDocks.map((dock, index) => {
    const height = 1.2
    const length = dock.length ?? 30
    const depth = dock.depth ?? 18
    const width = Math.max(25, length * 0.25)
    const thickness = Math.max(12, depth * 0.6)
    const halfWidth = width / 2
    const halfHeight = height / 2
    const halfThickness = thickness / 2
    const status = DOCK_STATUS_SEQUENCE[index % DOCK_STATUS_SEQUENCE.length]
    return {
      src: dock,
      index,
      name: dock.name ?? `Dock ${index + 1}`,
      id: dock.id != null ? `dock-${dock.id}` : `dock-${index + 1}`,
      halfWidth,
      halfHeight,
      halfThickness,
      status,
    }
  })

  // Distribute docks across four sides (top, right, bottom, left) as evenly as possible
  const n = temp.length
  const base = Math.floor(n / 4)
  let remainder = n % 4
  const perSide: number[] = [base, base, base, base]
  for (let i = 0; i < 4 && remainder > 0; i++, remainder--) {
    perSide[i]++
  }

  const platformHalf = 110 // must match PortInfrastructureModel platformHalf
  const sides: Array<Array<typeof temp[0]>> = [[], [], [], []] // top,right,bottom,left
  let cursor = 0
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < perSide[side]; i++) {
      sides[side].push(temp[cursor++])
    }
  }

  const docks: PortData['docks'] = []

  // Helper to place docks on a side
  const placeSide = (sideIndex: number) => {
    const list = sides[sideIndex]
    if (!list.length) return
    // total width along the side
    const total = list.reduce((s, it) => s + it.halfWidth * 2, 0)
    // start coordinate (centered)
    let coord = -total / 2
    for (const it of list) {
      const centerOffset = coord + it.halfWidth
      let posX = 0
      let posZ = 0
      let rotation = 0
      // top (north): z = -platformHalf - halfThickness, x = centerOffset
      if (sideIndex === 0) {
        posX = centerOffset
        posZ = -platformHalf - it.halfThickness
        rotation = 0
      }
      // right (east): x = platformHalf + halfThickness, z = centerOffset
      if (sideIndex === 1) {
        posX = platformHalf + it.halfThickness
        posZ = centerOffset
        rotation = Math.PI / 2
      }
      // bottom (south)
      if (sideIndex === 2) {
        posX = centerOffset
        posZ = platformHalf + it.halfThickness
        rotation = 0
      }
      // left (west)
      if (sideIndex === 3) {
        posX = -platformHalf - it.halfThickness
        posZ = centerOffset
        rotation = Math.PI / 2
      }

      const dockObj = {
        id: it.id,
        name: it.name,
        position: [posX, it.halfHeight, posZ] as [number, number, number],
        dimensions: [it.halfWidth, it.halfHeight, it.halfThickness] as [number, number, number],
        color: '#8B7355',
        status: it.status as 'available' | 'occupied' | 'maintenance',
        rotation,
      }
      docks.push(dockObj)
      if (it.src.id != null) dockLookup.set(it.src.id, dockObj)

      coord += it.halfWidth * 2
    }
  }

  placeSide(0)
  placeSide(1)
  placeSide(2)
  placeSide(3)

  return { docks, dockLookup }
}

const computeStorageDimensions = (area: StorageArea): [number, number, number] => {
  const capacity = area.maxCapacityTEU ?? 600
  const footprint = clamp(capacity / 200, 12, 28)
  const isYard = (area.type ?? '').toString().toLowerCase() === 'yard'
  const height = isYard ? 5 : 10
  const depth = isYard ? footprint * 1.2 : footprint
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

  // Storage areas no topo da plataforma central (elevação Y=3)
  const platformHeight = 3
  const storageSpacing = 25
  const gridSize = 3 // 3x3 grid
  const row = Math.floor(index / gridSize)
  const col = index % gridSize
  // Grid centrado na plataforma
  const baseX = (col - 1) * storageSpacing
  const baseZ = (row - 1) * storageSpacing
  // Return Y as the platform top so the warehouse/yard code positions
  // the object's geometry relative to that base (they add half-height internally).
  return [baseX, platformHeight, baseZ]
}

const convertStorageAreas = (storageAreas: StorageArea[], dockLookup: DockLookup): PortData['warehouses'] =>
  storageAreas.map((area, index) => {
    const dimensions = computeStorageDimensions(area)
    const position = computeStoragePosition(area, index, dockLookup, dimensions)
    const isYard = (area.type ?? '').toString().toLowerCase() === 'yard'
    return {
      id: area.id ?? `storage-${index + 1}`,
      name: area.location || `${area.type} ${index + 1}`,
      position,
      dimensions,
      color: isYard ? '#3B82F6' : '#D2691E',
      capacity: area.maxCapacityTEU ?? 0,
      currentLoad: area.currentOccupancyTEU ?? 0,
      category: isYard ? 'yard' : 'warehouse',
    }
  })

const computeSeaDimensions = (docks: PortData['docks']): [number, number] => {
  if (!docks.length) {
    return DEFAULT_SEA_DIMENSIONS
  }

  // Mar circular ao redor do terminal central
  // Raio: centro até doca (120) + vessel (25) + margem (100) = 245
  const radius = 245
  const width = radius * 2 + 200
  const depth = radius * 2 + 200
  return [width, depth]
}

const buildPlaceholderVessels = (docks: PortData['docks']): PortData['vessels'] =>
  docks.slice(0, Math.min(5, docks.length)).map((dock, idx) => {
    // Original sizes reduced by 2 (half size)
    const vesselWidth = (dock.dimensions[0] * 0.7) / 2
    const vesselDepth = (dock.dimensions[2] * 0.9) / 2
    const vesselHeight = 10 / 2

    // Vessel atracado ao lado da doca (lado externo - mar)
    const dockX = dock.position[0]
    const dockZ = dock.position[2]
    let distance = Math.sqrt(dockX * dockX + dockZ * dockZ)
    // Safety: if dock placed at center, default direction towards negative Z (north)
    let dirX = 0
    let dirZ = -1
    if (distance > 1e-3) {
      dirX = dockX / distance
      dirZ = dockZ / distance
    } else {
      distance = Math.max(distance, 1)
    }

    // Compute offset so vessel is placed beside the dock, not overlapping
    // offset = dock_depth/2 + vessel_depth/2 + clearance
    const dockDepth = dock.dimensions[2]
    const clearance = 6 // safe buffer in world units
    const offset = dockDepth / 2 + vesselDepth / 2 + clearance

    return {
      id: `vessel-${idx + 1}`,
      name: `Docked Vessel ${idx + 1}`,
      position: [
        dockX + dirX * offset,
        vesselHeight / 2,
        dockZ + dirZ * offset,
      ],
      dimensions: [vesselWidth, vesselHeight, vesselDepth],
      color: ['#4169E1', '#DC143C', '#228B22', '#FF6347', '#FFD700'][idx % 5],
      type: idx % 2 === 0 ? 'cargo' : 'container',
      dockId: dock.id,
    }
  })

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
