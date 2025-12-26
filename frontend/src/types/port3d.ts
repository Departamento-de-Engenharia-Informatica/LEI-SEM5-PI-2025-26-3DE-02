/**
 * Tipos TypeScript para o mÃ³dulo de visualizaÃ§Ã£o 3D do porto
 * Sprint B - User Story 3.3.1
 */

/**
 * Representa uma doca (cais) no porto
 */
export interface Dock {
  id: string
  name: string
  position: [number, number, number] // [x, y, z]
  dimensions: [number, number, number] // [width, height, depth]
  color: string
  status: 'available' | 'occupied' | 'maintenance'
  rotation?: number // optional Y rotation in radians
  numberOfSTSCranes?: number
}

/**
 * Representa um armazÃ©m no porto
 */
export interface Warehouse {
  id: string
  name: string
  position: [number, number, number]
  dimensions: [number, number, number]
  color: string
  capacity: number
  currentLoad: number
  category?: 'warehouse' | 'yard'
  rotation?: number
}

/**
 * Representa um navio no porto
 */
export interface Vessel {
  id: string
  name: string
  position: [number, number, number]
  dimensions: [number, number, number]
  color: string
  type: 'cargo' | 'container' | 'tanker' | 'passenger'
  dockId?: string // ID da doca onde estÃ¡ atracado (se aplicÃ¡vel)
}

/**
 * Dados completos do porto para visualizaÃ§Ã£o 3D
 */
export interface PortData {
  docks: Dock[]
  warehouses: Warehouse[]
  vessels: Vessel[]
  seaDimensions: [number, number] // [width, depth] do plano do mar
}

/**
 * Props para componentes de modelos 3D
 */
export interface Model3DProps {
  position: [number, number, number]
  dimensions: [number, number, number]
  color: string
  label?: string
  rotation?: number
}
