/**
 * Componente SeaPlane - Plano do mar para a visualizaÃ§Ã£o 3D do porto
 * Sprint B - User Story 3.3.1
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface SeaPlaneProps {
  width: number
  depth: number
}

/**
 * Componente que renderiza o plano do mar com efeito de ondulaÃ§Ã£o
 */
const SeaPlane = ({ width, depth }: SeaPlaneProps) => {
  const meshRef = useRef<THREE.Mesh>(null)

  // AnimaÃ§Ã£o sutil de ondulaÃ§Ã£o do mar
  useFrame((state) => {
    if (meshRef.current) {
      const time = state.clock.getElapsedTime()
      // Movimento sutil de ondulaÃ§Ã£o vertical
      meshRef.current.position.y = Math.sin(time * 0.5) * 0.1
    }
  })

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      {/* Geometria do plano */}
      <planeGeometry args={[width, depth, 32, 32]} />
      
      {/* Material do mar com cor azul e propriedades realistas */}
      <meshStandardMaterial
        color="#1e90ff"
        metalness={0.3}
        roughness={0.4}
        transparent
        opacity={0.9}
      />
    </mesh>
  )
}

export default SeaPlane
