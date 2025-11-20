/**
 * Componente SeaPlane - Plano do mar para a visualização 3D do porto
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'

export interface SeaColors {
  deepColor: string
  shallowColor: string
  foamColor: string
}

export interface SeaPlaneInstance {
  mesh: THREE.Mesh
  update: (elapsed: number) => void
  setColors: (colors: SeaColors) => void
}

interface SeaPlaneProps {
  width: number
  depth: number
}

// The previous sea used a custom animated shader with textures and foam effects.
// Per request, we remove the shader-based texture and use a plain, flat water material.

/**
 * Função que cria o plano do mar em three.js com shader customizado.
 * Features: multi-layered wave simulation, depth-based coloring, sparkle effects
 */
const createSeaPlane = ({ width, depth }: SeaPlaneProps): SeaPlaneInstance => {
  // create a simple plane with a flat water material (no texture/shader)
  const geometry = new THREE.PlaneGeometry(width, depth, 1, 1)
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#38bdf8'),
    metalness: 0.05,
    roughness: 0.65,
    side: THREE.DoubleSide,
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.receiveShadow = true

  const update = (_elapsed: number) => {
    // no-op for flat sea
  }

  const setColors = ({ deepColor, shallowColor }: SeaColors) => {
    // use shallow color as base; deepColor not used for flat material
    try {
      (material as THREE.MeshStandardMaterial).color.set(shallowColor)
    } catch (e) {
      // ignore invalid color
    }
  }

  return { mesh, update, setColors }
}

export default createSeaPlane
