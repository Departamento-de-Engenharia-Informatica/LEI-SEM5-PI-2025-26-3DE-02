/**
 * Tipos TypeScript para o módulo de visualização 3D do porto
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
}

/**
 * Representa um armazém no porto
 */
export interface Warehouse {
  id: string
  name: string
  position: [number, number, number]
  dimensions: [number, number, number]
  color: string
  capacity: number
  currentLoad: number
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
  dockId?: string // ID da doca onde está atracado (se aplicável)
}

/**
 * Dados completos do porto para visualização 3D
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
}
