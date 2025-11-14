/**
 * Componente WarehouseModel - Modelo 3D de um armazÃ©m
 * Sprint B - User Story 3.3.1
 */

import { useState } from 'react'
import { Text } from '@react-three/drei'
import { Model3DProps } from '../../types/port3d'

interface WarehouseModelProps extends Model3DProps {
  capacity?: number
  currentLoad?: number
}

/**
 * Componente que renderiza um armazÃ©m 3D com informaÃ§Ãµes de capacidade
 */
const WarehouseModel = ({ 
  position, 
  dimensions, 
  color, 
  label,
  capacity = 1000,
  currentLoad = 500
}: WarehouseModelProps) => {
  const [hovered, setHovered] = useState(false)

  // Calcula percentagem de ocupaÃ§Ã£o
  const loadPercentage = (currentLoad / capacity) * 100

  // Define cor baseada na ocupaÃ§Ã£o
  const getLoadColor = () => {
    if (loadPercentage >= 90) return '#F44336' // Vermelho - quase cheio
    if (loadPercentage >= 70) return '#FF9800' // Laranja - moderado
    return '#4CAF50' // Verde - espaÃ§o disponÃ­vel
  }

  return (
    <group position={position}>
      {/* Corpo principal do armazÃ©m (estrutura metÃ¡lica industrial) */}
      <mesh
        castShadow
        receiveShadow
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={dimensions} />
        <meshStandardMaterial 
          color={hovered ? '#D4D4D4' : '#B0B0B0'}
          metalness={0.4}
          roughness={0.7}
        />
      </mesh>

      {/* Faixas horizontais (chapas metÃ¡licas corrugadas) */}
      {[0.3, 0, -0.3].map((yOffset, i) => (
        <mesh key={i} position={[dimensions[0] / 2 + 0.05, yOffset * dimensions[1], 0]} castShadow>
          <boxGeometry args={[0.1, dimensions[1] * 0.25, dimensions[2] * 0.95]} />
          <meshStandardMaterial 
            color={i % 2 === 0 ? '#9E9E9E' : '#ABABAB'}
            metalness={0.5}
            roughness={0.6}
          />
        </mesh>
      ))}

      {/* Telhado inclinado a duas Ã¡guas (cobertura industrial) */}
      <group position={[0, dimensions[1] / 2 + 0.1, 0]}>
        {/* Lado esquerdo */}
        <mesh 
          position={[-dimensions[0] / 4, 1.5, 0]}
          rotation={[0, 0, Math.PI / 6]}
          castShadow
        >
          <boxGeometry args={[dimensions[0] / 2 + 0.5, 0.15, dimensions[2] * 1.05]} />
          <meshStandardMaterial 
            color="#8B0000"
            metalness={0.6}
            roughness={0.4}
          />
        </mesh>
        {/* Lado direito */}
        <mesh 
          position={[dimensions[0] / 4, 1.5, 0]}
          rotation={[0, 0, -Math.PI / 6]}
          castShadow
        >
          <boxGeometry args={[dimensions[0] / 2 + 0.5, 0.15, dimensions[2] * 1.05]} />
          <meshStandardMaterial 
            color="#8B0000"
            metalness={0.6}
            roughness={0.4}
          />
        </mesh>
        {/* Cumeeira (topo do telhado) */}
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[0.3, 0.3, dimensions[2] * 1.1]} />
          <meshStandardMaterial color="#5A0000" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* PortÃ£o industrial de enrolar (frente) */}
      <group position={[dimensions[0] / 2 + 0.06, -dimensions[1] / 4, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.15, dimensions[1] / 2, dimensions[2] / 2.5]} />
          <meshStandardMaterial 
            color="#404040"
            metalness={0.6}
            roughness={0.5}
          />
        </mesh>
        {/* Linhas horizontais (faixas do portÃ£o) */}
        {[-0.3, -0.1, 0.1, 0.3].map((y, i) => (
          <mesh key={i} position={[0.02, y * (dimensions[1] / 2), 0]}>
            <boxGeometry args={[0.08, 0.15, dimensions[2] / 2.5]} />
            <meshStandardMaterial color="#505050" metalness={0.7} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Janelas industriais (laterais) */}
      {[-1, 1].map((side, idx) => (
        <group key={idx}>
          {[-dimensions[2] / 3, 0, dimensions[2] / 3].map((z, i) => (
            <mesh 
              key={i} 
              position={[side * (dimensions[0] / 2 + 0.06), dimensions[1] / 4, z]}
              castShadow
            >
              <boxGeometry args={[0.12, dimensions[1] / 5, dimensions[2] / 8]} />
              <meshStandardMaterial 
                color="#4A90E2"
                transparent
                opacity={0.4}
                metalness={0.9}
                roughness={0.1}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* ChaminÃ© de ventilaÃ§Ã£o */}
      <mesh position={[dimensions[0] / 3, dimensions[1] / 2 + 3.5, dimensions[2] / 3]} castShadow>
        <cylinderGeometry args={[0.4, 0.5, 3, 8]} />
        <meshStandardMaterial color="#696969" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* Unidade de ar condicionado / ventilaÃ§Ã£o */}
      <mesh position={[-dimensions[0] / 3, dimensions[1] / 2 + 0.8, dimensions[2] / 3]} castShadow>
        <boxGeometry args={[1.5, 0.6, 1]} />
        <meshStandardMaterial color="#A9A9A9" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Caixas de carga empilhadas (visualizaÃ§Ã£o de ocupaÃ§Ã£o) */}
      {loadPercentage > 30 && (
        <group position={[0, -dimensions[1] / 2, 0]}>
          {Array.from({ length: Math.min(Math.floor(loadPercentage / 20), 4) }).map((_, layer) => (
            <group key={layer} position={[0, layer * 1.2 + 0.6, 0]}>
              {[-1.5, 0, 1.5].map((x, i) => (
                <mesh key={i} position={[x, 0, 0]} castShadow>
                  <boxGeometry args={[1, 1, 1]} />
                  <meshStandardMaterial 
                    color={['#8B4513', '#CD853F', '#DEB887'][i]}
                    metalness={0.1}
                    roughness={0.9}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      )}

      {/* IluminaÃ§Ã£o externa */}
      {[dimensions[0] / 3, -dimensions[0] / 3].map((x, i) => (
        <group key={i} position={[x, dimensions[1] / 2 + 0.5, dimensions[2] / 2 + 0.3]}>
          <mesh>
            <sphereGeometry args={[0.3, 12, 12]} />
            <meshStandardMaterial 
              color="#FFE4B5" 
              emissive="#FFE4B5"
              emissiveIntensity={0.6}
            />
          </mesh>
          <pointLight color="#FFE4B5" intensity={8} distance={15} />
        </group>
      ))}

      {/* Label 3D (nome do armazÃ©m) */}
      {label && (
        <Text
          position={[0, dimensions[1] + 4, 0]}
          fontSize={1.2}
          color="white"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.12}
          outlineColor="black"
        >
          {label}
        </Text>
      )}

      {/* Indicador de capacidade (hover) */}
      {hovered && (
        <Text
          position={[0, dimensions[1] + 5.5, 0]}
          fontSize={0.8}
          color={getLoadColor()}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.08}
          outlineColor="black"
        >
          {`${loadPercentage.toFixed(0)}% (${currentLoad}/${capacity}t)`}
        </Text>
      )}

      {/* Painel LED de status de ocupaÃ§Ã£o (frente) */}
      <group position={[dimensions[0] / 2 + 0.2, dimensions[1] / 3, 0]}>
        {/* Moldura do painel */}
        <mesh castShadow>
          <boxGeometry args={[0.1, 2, dimensions[2] * 0.3]} />
          <meshStandardMaterial color="#1A1A1A" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Display LED */}
        <mesh position={[0.06, 0, 0]}>
          <boxGeometry args={[0.05, 1.8, dimensions[2] * 0.28]} />
          <meshStandardMaterial 
            color={getLoadColor()}
            emissive={getLoadColor()}
            emissiveIntensity={0.7}
          />
        </mesh>
        {/* Barra de progresso vertical */}
        <mesh position={[0.08, -0.9 + (1.8 * loadPercentage / 100) / 2, 0]}>
          <boxGeometry args={[0.04, 1.8 * (loadPercentage / 100), dimensions[2] * 0.25]} />
          <meshStandardMaterial 
            color="#00FF00"
            emissive="#00FF00"
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>
    </group>
  )
}

export default WarehouseModel
