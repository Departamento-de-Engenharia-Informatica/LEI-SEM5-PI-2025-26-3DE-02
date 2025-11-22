/**
 * Service for fetching 3D visualization settings from backend
 */

import api from '../api'
import { PortVisualizationSettings, ElementVisualization } from '@/types/visualization'

export const visualizationService = {
  /**
   * Get all visualization settings for port elements
   */
  async getVisualizationSettings(): Promise<PortVisualizationSettings> {
    const response = await api.get<PortVisualizationSettings>('/visualization/settings')
    return response.data
  },

  /**
   * Get visualization settings for a specific element category
   */
  async getElementVisualization(category: string): Promise<ElementVisualization> {
    const response = await api.get<ElementVisualization>(`/visualization/settings/${category}`)
    return response.data
  },
}

