/**
 * Componente SeaPlane - Plano do mar para a visualizaÃ§Ã£o 3D do porto
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'

export interface SeaPlaneInstance {
  mesh: THREE.Mesh
  update: (elapsed: number) => void
}

interface SeaPlaneProps {
  width: number
  depth: number
}

/**
 * FunÃ§Ã£o que cria o plano do mar em three.js puro.
 */
const createSeaPlane = ({ width, depth }: SeaPlaneProps): SeaPlaneInstance => {
  const geometry = new THREE.PlaneGeometry(width, depth, 32, 32)
  const material = new THREE.MeshStandardMaterial({
    color: '#1e90ff',
    metalness: 0.3,
    roughness: 0.4,
    transparent: true,
    opacity: 0.9,
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.receiveShadow = true

  const update = (elapsed: number) => {
    mesh.position.y = Math.sin(elapsed * 0.5) * 0.1
  }

  return { mesh, update }
}

export default createSeaPlane
