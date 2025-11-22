/**
 * Types for 3D visualization configuration from backend
 */

export interface Material3DConfig {
  colorMap: string
  roughnessMap?: string
  bumpMap?: string
  normalMap?: string
  metalnessMap?: string
  roughness: number
  metalness: number
  baseColor: string
}

export interface GeometryConfig {
  positionX: number
  positionY: number
  positionZ: number
  width?: number
  height?: number
  depth?: number
  rotationX: number
  rotationY: number
  rotationZ: number
}

export interface ElementVisualization {
  category: string
  description: string
  material: Material3DConfig
  geometry?: GeometryConfig
}

export interface PortVisualizationSettings {
  textureBasePath: string
  elements: Record<string, ElementVisualization>
}

