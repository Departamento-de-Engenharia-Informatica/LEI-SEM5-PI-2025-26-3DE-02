/**
 * Componente DockModel - Modelo 3D de uma doca (cais)
 * Sprint B - User Story 3.3.1
 */

import { useState } from 'react'
import { Text } from '@react-three/drei'
import { Model3DProps } from '@/types/port3d'

interface DockModelProps extends Model3DProps {
  status?: 'available' | 'occupied' | 'maintenance'
}

/**
 * Componente que renderiza uma doca 3D com indicaÃ§Ã£o de status
 */
const DockModel = ({ 
  position, 
  dimensions, 
  color, 
  label,
  status = 'available'
}: DockModelProps) => {
  const [hovered, setHovered] = useState(false)

  // Define cor baseada no status
  const getStatusColor = () => {
    if (hovered) return '#FFFF00' // Amarelo quando hover
    
    switch (status) {
      case 'available':
        return '#4CAF50' // Verde
      case 'occupied':
        return '#FF9800' // Laranja
      case 'maintenance':
        return '#F44336' // Vermelho
      default:
        return color
    }
  }

  return (
    <group position={position}>
      {/* Plataforma principal da doca (concreto) */}
      <mesh
        castShadow
        receiveShadow
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={dimensions} />
        <meshStandardMaterial 
          color="#5A5A5A" 
          metalness={0.1}
          roughness={0.95}
        />
      </mesh>

      {/* Faixa de marcaÃ§Ã£o colorida (indicaÃ§Ã£o visual do status) */}
      <mesh position={[0, dimensions[1] / 2 + 0.05, 0]}>
        <boxGeometry args={[dimensions[0] * 0.9, 0.1, dimensions[2] * 0.2]} />
        <meshStandardMaterial 
          color={getStatusColor()} 
          emissive={getStatusColor()}
          emissiveIntensity={0.4}
          metalness={0.3}
          roughness={0.6}
        />
      </mesh>

      {/* Pilares de amarraÃ§Ã£o (bollards) - 4 cantos */}
      {[
        [dimensions[0] / 2 - 1, 0, dimensions[2] / 2 - 1],
        [dimensions[0] / 2 - 1, 0, -dimensions[2] / 2 + 1],
        [-dimensions[0] / 2 + 1, 0, dimensions[2] / 2 - 1],
        [-dimensions[0] / 2 + 1, 0, -dimensions[2] / 2 + 1],
      ].map((pos, idx) => (
        <group key={idx} position={pos as [number, number, number]}>
          <mesh position={[0, dimensions[1] / 2 + 1, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.5, 2, 12]} />
            <meshStandardMaterial 
              color="#2C2C2C"
              metalness={0.8}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, dimensions[1] / 2 + 2.2, 0]} castShadow>
            <torusGeometry args={[0.6, 0.15, 8, 16]} />
            <meshStandardMaterial 
              color="#1A1A1A"
              metalness={0.9}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Guarda-corpo metÃ¡lico ao longo da doca */}
      <group position={[0, dimensions[1] / 2 + 0.8, dimensions[2] / 2]}>
        {/* Barra horizontal */}
        <mesh castShadow>
          <boxGeometry args={[dimensions[0] * 0.95, 0.1, 0.1]} />
          <meshStandardMaterial color="#FFA500" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Postes verticais */}
        {[-dimensions[0] / 3, 0, dimensions[0] / 3].map((x, i) => (
          <mesh key={i} position={[x, -0.4, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.8, 8]} />
            <meshStandardMaterial color="#FFA500" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* Grua portuÃ¡ria (braÃ§o de carga) */}
      <group position={[-dimensions[0] / 3, dimensions[1] / 2, 0]}>
        {/* Base da grua */}
        <mesh castShadow>
          <cylinderGeometry args={[0.8, 1.2, 2, 8]} />
          <meshStandardMaterial color="#FFD700" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Torre vertical */}
        <mesh position={[0, 5, 0]} castShadow>
          <boxGeometry args={[0.6, 8, 0.6]} />
          <meshStandardMaterial color="#FFD700" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* BraÃ§o horizontal */}
        <mesh position={[3, 8.5, 0]} rotation={[0, 0, -Math.PI / 12]} castShadow>
          <boxGeometry args={[6, 0.4, 0.4]} />
          <meshStandardMaterial color="#FF8C00" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Cabo de elevaÃ§Ã£o */}
        <mesh position={[4, 5, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 7, 6]} />
          <meshStandardMaterial color="#1C1C1C" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>

      {/* IluminaÃ§Ã£o da doca (postes de luz) */}
      {[dimensions[0] / 4, -dimensions[0] / 4].map((x, i) => (
        <group key={i} position={[x, dimensions[1] / 2, -dimensions[2] / 2 + 0.5]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.15, 0.2, 6, 8]} />
            <meshStandardMaterial color="#4A4A4A" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh position={[0, 3.5, 0]}>
            <sphereGeometry args={[0.4, 12, 12]} />
            <meshStandardMaterial 
              color="#FFFFAA" 
              emissive="#FFFFAA"
              emissiveIntensity={status === 'available' ? 0.8 : 0.2}
            />
          </mesh>
          <pointLight position={[0, 3.5, 0]} color="#FFFFAA" intensity={status === 'available' ? 15 : 5} distance={20} />
        </group>
      ))}

      {/* Label 3D (nome da doca) */}
      {label && (
        <Text
          position={[0, dimensions[1] + 2, 0]}
          fontSize={1.5}
          color="white"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.15}
          outlineColor="black"
        >
          {label}
        </Text>
      )}

      {/* Indicador de status (semÃ¡foro) */}
      {status && (
        <group position={[dimensions[0] / 2 - 1, dimensions[1] / 2 + 2, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.3, 0.3, 2, 8]} />
            <meshStandardMaterial color="#1A1A1A" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <sphereGeometry args={[0.5, 16, 16]} />
            <meshStandardMaterial 
              color={getStatusColor()} 
              emissive={getStatusColor()}
              emissiveIntensity={0.8}
            />
          </mesh>
          <pointLight position={[0, 1.2, 0]} color={getStatusColor()} intensity={10} distance={15} />
        </group>
      )}
    </group>
  )
}

export default DockModel
