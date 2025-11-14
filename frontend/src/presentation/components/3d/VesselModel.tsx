/**
 * Componente VesselModel - Modelo 3D de um navio
 * Sprint B - User Story 3.3.1
 */

import { useState, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import { Model3DProps } from '../../types/port3d'
import * as THREE from 'three'

interface VesselModelProps extends Model3DProps {
  type?: 'cargo' | 'container' | 'tanker' | 'passenger'
  isDockedAt?: string
}

/**
 * Componente que renderiza um navio 3D com animaÃ§Ã£o
 */
const VesselModel = ({ 
  position, 
  dimensions, 
  color, 
  label,
  type = 'cargo',
  isDockedAt
}: VesselModelProps) => {
  const [hovered, setHovered] = useState(false)
  const groupRef = useRef<THREE.Group>(null)

  // AnimaÃ§Ã£o de balanÃ§o suave se o navio nÃ£o estiver atracado
  useFrame((state) => {
    if (groupRef.current && !isDockedAt) {
      const time = state.clock.getElapsedTime()
      // BalanÃ§o rotacional suave
      groupRef.current.rotation.z = Math.sin(time * 0.5) * 0.05
      // Movimento vertical suave
      groupRef.current.position.y = position[1] + Math.sin(time * 0.8) * 0.3
    }
  })

  // Cor baseada no tipo de navio
  const getTypeColor = () => {
    if (hovered) return '#FFFF00'
    
    switch (type) {
      case 'cargo':
        return '#4169E1' // Azul
      case 'container':
        return '#DC143C' // Vermelho
      case 'tanker':
        return '#228B22' // Verde
      case 'passenger':
        return '#FFD700' // Dourado
      default:
        return color
    }
  }

  return (
    <group ref={groupRef} position={position}>
      {/* Casco do navio (hull) - base mais larga e realista */}
      <mesh
        castShadow
        receiveShadow
        position={[0, -dimensions[1] * 0.2, 0]}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[dimensions[0], dimensions[1] * 0.6, dimensions[2]]} />
        <meshStandardMaterial 
          color={getTypeColor()}
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Faixa inferior do casco (anti-fouling paint) */}
      <mesh position={[0, -dimensions[1] * 0.45, 0]} castShadow>
        <boxGeometry args={[dimensions[0] * 1.01, dimensions[1] * 0.15, dimensions[2] * 1.01]} />
        <meshStandardMaterial 
          color="#8B0000"
          metalness={0.3}
          roughness={0.7}
        />
      </mesh>

      {/* Proa (frente) do navio - forma mais hidrodinÃ¢mica */}
      <mesh position={[dimensions[0] / 2 + 1.5, -dimensions[1] * 0.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <coneGeometry args={[dimensions[1] * 0.35, 3, 6]} />
        <meshStandardMaterial 
          color={getTypeColor()}
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Bulbo da proa (bulbous bow) - melhora hidrodinÃ¢mica */}
      <mesh position={[dimensions[0] / 2 + 2.5, -dimensions[1] * 0.5, 0]} castShadow>
        <sphereGeometry args={[0.8, 12, 12]} />
        <meshStandardMaterial 
          color="#8B0000"
          metalness={0.4}
          roughness={0.6}
        />
      </mesh>

      {/* ConvÃ©s principal (deck) */}
      <mesh position={[0, dimensions[1] * 0.1, 0]} castShadow>
        <boxGeometry args={[dimensions[0] * 0.95, 0.2, dimensions[2] * 0.95]} />
        <meshStandardMaterial 
          color="#A9A9A9"
          metalness={0.5}
          roughness={0.6}
        />
      </mesh>

      {/* Superestrutura (cabine de comando) - multi-andares */}
      <group position={[-dimensions[0] / 3, dimensions[1] * 0.2, 0]}>
        {/* Andar 1 */}
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[dimensions[0] / 3.5, 3, dimensions[2] * 0.7]} />
          <meshStandardMaterial 
            color="#F5F5F5"
            metalness={0.3}
            roughness={0.7}
          />
        </mesh>
        {/* Andar 2 */}
        <mesh position={[0, 3.5, 0]} castShadow>
          <boxGeometry args={[dimensions[0] / 4, 2, dimensions[2] * 0.6]} />
          <meshStandardMaterial 
            color="#E8E8E8"
            metalness={0.3}
            roughness={0.7}
          />
        </mesh>
        {/* Ponte de comando (bridge) */}
        <mesh position={[0, 5, 0]} castShadow>
          <boxGeometry args={[dimensions[0] / 4.5, 1, dimensions[2] * 0.65]} />
          <meshStandardMaterial 
            color="#FFFFFF"
            metalness={0.4}
            roughness={0.6}
          />
        </mesh>
        {/* Janelas da ponte */}
        {[-1, -0.3, 0.3, 1].map((z, i) => (
          <mesh key={i} position={[dimensions[0] / 8 + 0.05, 5, z * (dimensions[2] * 0.15)]}>
            <boxGeometry args={[0.08, 0.6, 0.4]} />
            <meshStandardMaterial 
              color="#4A90E2"
              transparent
              opacity={0.5}
              metalness={0.9}
              roughness={0.1}
            />
          </mesh>
        ))}
      </group>

      {/* ChaminÃ© (funnel) - design moderno */}
      <group position={[-dimensions[0] / 3, dimensions[1] * 0.2 + 5.5, dimensions[2] * 0.2]}>
        <mesh castShadow>
          <cylinderGeometry args={[1, 1.2, 3, 12]} />
          <meshStandardMaterial 
            color="#FF6347"
            metalness={0.6}
            roughness={0.4}
          />
        </mesh>
        {/* Topo da chaminÃ© */}
        <mesh position={[0, 1.8, 0]} castShadow>
          <cylinderGeometry args={[1.1, 1, 0.4, 12]} />
          <meshStandardMaterial 
            color="#2C2C2C"
            metalness={0.8}
            roughness={0.3}
          />
        </mesh>
        {/* Faixa decorativa */}
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[1.05, 1.15, 0.5, 12]} />
          <meshStandardMaterial 
            color="#FFD700"
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Mastros e antenas */}
      <group position={[-dimensions[0] / 3, dimensions[1] * 0.2 + 5.8, -dimensions[2] * 0.2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.15, 0.2, 6, 8]} />
          <meshStandardMaterial color="#696969" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Antena radar */}
        <mesh position={[0, 3.5, 0]} rotation={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.8, 0.1, 1.2]} />
          <meshStandardMaterial color="#4A4A4A" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* Guindaste de carga (para cargo ships) */}
      {(type === 'cargo' || type === 'container') && (
        <group position={[dimensions[0] / 4, dimensions[1] * 0.2, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.4, 0.5, 6, 8]} />
            <meshStandardMaterial color="#FFD700" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[2, 2.5, 0]} rotation={[0, 0, -Math.PI / 6]} castShadow>
            <boxGeometry args={[4, 0.3, 0.3]} />
            <meshStandardMaterial color="#FF8C00" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* Containers (se for navio porta-contentores) - mais realistas */}
      {type === 'container' && (
        <group position={[dimensions[0] * 0.15, dimensions[1] * 0.2, 0]}>
          {[0, 1, 2, 3].map((row) => (
            <group key={row}>
              {[-1.5, -0.5, 0.5, 1.5].map((col) => {
                const colors = ['#E53935', '#1E88E5', '#43A047', '#FB8C00', '#8E24AA']
                const colorIdx = (row * 4 + (col + 2)) % colors.length
                return (
                  <mesh 
                    key={`${row}-${col}`}
                    position={[
                      col * 2, 
                      0.6 + row * 2.2,
                      0
                    ]}
                    castShadow
                  >
                    <boxGeometry args={[1.8, 2, dimensions[2] * 0.5]} />
                    <meshStandardMaterial 
                      color={colors[colorIdx]}
                      metalness={0.7}
                      roughness={0.3}
                    />
                  </mesh>
                )
              })}
            </group>
          ))}
        </group>
      )}

      {/* Tanques cilÃ­ndricos (se for tanker) */}
      {type === 'tanker' && (
        <group position={[dimensions[0] * 0.1, dimensions[1] * 0.3, 0]}>
          {[-2, 0, 2].map((x, i) => (
            <mesh key={i} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[dimensions[2] * 0.35, dimensions[2] * 0.35, dimensions[0] * 0.4, 16]} />
              <meshStandardMaterial 
                color="#2E7D32"
                metalness={0.8}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Botes salva-vidas */}
      {[-1, 1].map((side, idx) => (
        <group key={idx} position={[-dimensions[0] / 4, dimensions[1] * 0.2 + 1, side * dimensions[2] / 2]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.4, 1.5, 8, 12]} />
            <meshStandardMaterial color="#FF6B35" metalness={0.4} roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Label 3D (nome do navio) */}
      {label && (
        <Text
          position={[0, dimensions[1] + 8, 0]}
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

      {/* Indicador de status de atracaÃ§Ã£o */}
      {hovered && (
        <Text
          position={[0, dimensions[1] + 10, 0]}
          fontSize={0.9}
          color={isDockedAt ? '#4CAF50' : '#FF9800'}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.08}
          outlineColor="black"
        >
          {isDockedAt ? `Docked at: ${isDockedAt}` : 'Anchored'}
        </Text>
      )}

      {/* Luzes de navegaÃ§Ã£o (vermelha - bombordo, verde - estibordo, branca - mastro) */}
      <pointLight position={[dimensions[0] / 2, dimensions[1] * 0.5, 0]} color="red" intensity={8} distance={15} />
      <pointLight position={[-dimensions[0] / 2, dimensions[1] * 0.5, 0]} color="green" intensity={8} distance={15} />
      <pointLight position={[0, dimensions[1] + 6, 0]} color="white" intensity={12} distance={20} />
      
      {/* Holofote de busca (searchlight) */}
      {!isDockedAt && (
        <spotLight
          position={[-dimensions[0] / 3, dimensions[1] * 0.2 + 5, dimensions[2] * 0.3]}
          angle={Math.PI / 6}
          penumbra={0.5}
          intensity={20}
          distance={30}
          castShadow
          color="#FFFFCC"
          target-position={[dimensions[0], -5, 0]}
        />
      )}
    </group>
  )
}

export default VesselModel
