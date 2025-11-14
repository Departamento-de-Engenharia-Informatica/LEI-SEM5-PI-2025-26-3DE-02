/**
 * Dados mock do porto para visualizaÃ§Ã£o 3D
 * Sprint B - User Story 3.3.1
 * 
 * Este ficheiro contÃ©m dados simulados de docas, armazÃ©ns e navios.
 * No futuro (US 3.3.2 e 3.3.3), estes dados serÃ£o obtidos via REST API.
 */

import { PortData } from '@/types/port3d'

/**
 * Dados mock do porto com posiÃ§Ãµes e dimensÃµes de elementos
 */
export const mockPortData: PortData = {
  // DimensÃµes do plano do mar (largura x profundidade)
  seaDimensions: [200, 150],

  // Docas (cais) do porto
  docks: [
    {
      id: 'dock-1',
      name: 'Dock Alpha',
      position: [-50, 0.5, -40],
      dimensions: [30, 1, 15],
      color: '#8B7355',
      status: 'occupied'
    },
    {
      id: 'dock-2',
      name: 'Dock Beta',
      position: [-50, 0.5, -10],
      dimensions: [30, 1, 15],
      color: '#8B7355',
      status: 'available'
    },
    {
      id: 'dock-3',
      name: 'Dock Gamma',
      position: [-50, 0.5, 20],
      dimensions: [30, 1, 15],
      color: '#8B7355',
      status: 'occupied'
    },
    {
      id: 'dock-4',
      name: 'Dock Delta',
      position: [20, 0.5, -40],
      dimensions: [30, 1, 15],
      color: '#8B7355',
      status: 'maintenance'
    }
  ],

  // ArmazÃ©ns de carga
  warehouses: [
    {
      id: 'warehouse-1',
      name: 'Warehouse A',
      position: [-65, 5, -40],
      dimensions: [12, 10, 12],
      color: '#D2691E',
      capacity: 1000,
      currentLoad: 750
    },
    {
      id: 'warehouse-2',
      name: 'Warehouse B',
      position: [-65, 5, -10],
      dimensions: [12, 10, 12],
      color: '#CD853F',
      capacity: 1000,
      currentLoad: 500
    },
    {
      id: 'warehouse-3',
      name: 'Warehouse C',
      position: [-65, 5, 20],
      dimensions: [12, 10, 12],
      color: '#D2691E',
      capacity: 1200,
      currentLoad: 1100
    },
    {
      id: 'warehouse-4',
      name: 'Warehouse D',
      position: [5, 5, -40],
      dimensions: [12, 10, 12],
      color: '#CD853F',
      capacity: 800,
      currentLoad: 200
    },
    {
      id: 'warehouse-5',
      name: 'Storage E',
      position: [-80, 4, 40],
      dimensions: [20, 8, 15],
      color: '#B8860B',
      capacity: 2000,
      currentLoad: 1500
    }
  ],

  // Navios no porto
  vessels: [
    {
      id: 'vessel-1',
      name: 'MV Atlantic Star',
      position: [-35, 3, -40],
      dimensions: [25, 6, 8],
      color: '#4169E1',
      type: 'cargo',
      dockId: 'dock-1'
    },
    {
      id: 'vessel-2',
      name: 'SS Pacific Dream',
      position: [-35, 3, 20],
      dimensions: [28, 7, 10],
      color: '#DC143C',
      type: 'container',
      dockId: 'dock-3'
    },
    {
      id: 'vessel-3',
      name: 'MT Ocean Pioneer',
      position: [10, 2.5, 55],
      dimensions: [20, 5, 7],
      color: '#228B22',
      type: 'tanker'
    }
  ]
}

/**
 * FunÃ§Ã£o para simular carregamento assÃ­ncrono de dados
 * (preparaÃ§Ã£o para integraÃ§Ã£o futura com API REST)
 * 
 * @returns Promise com dados do porto
 */
export const fetchPortData = async (): Promise<PortData> => {
  // Simula delay de rede
  await new Promise(resolve => setTimeout(resolve, 500))
  
  return mockPortData
}

/**
 * FunÃ§Ã£o para obter cor baseada no status da doca
 */
export const getDockColorByStatus = (status: string): string => {
  switch (status) {
    case 'available':
      return '#4CAF50' // Verde
    case 'occupied':
      return '#FF9800' // Laranja
    case 'maintenance':
      return '#F44336' // Vermelho
    default:
      return '#8B7355' // Marrom padrÃ£o
  }
}
