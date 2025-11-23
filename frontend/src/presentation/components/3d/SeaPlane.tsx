/**
 * Componente SeaPlane - Plano do mar para a visualização 3D do porto
 * Sprint B - User Story 3.3.1 & 3.3.4
 */

import * as THREE from 'three'
import { Water } from 'three/examples/jsm/objects/Water'
import { GeometryConfig } from '@/types/visualization'

export interface SeaColors {
  deepColor: string
  shallowColor: string
  foamColor: string
}

export interface SeaPlaneInstance {
  mesh: THREE.Mesh | Water
  update: (elapsed: number) => void
  setColors: (colors: SeaColors) => void
}

interface SeaPlaneProps {
  width?: number
  depth?: number
  useThreeJsWater?: boolean
  waterColor?: string
  geometry?: GeometryConfig
}

/**
 * Creates the sea plane for 3D port visualization
 * Supports both simple flat material and Three.js Water shader
 */
const createSeaPlane = ({
  width = 10000,
  depth = 10000,
  useThreeJsWater = false,
  waterColor = '#38bdf8',
  geometry
}: SeaPlaneProps): SeaPlaneInstance => {

  // ========================================
  // GEOMETRY CONFIGURATION
  // ========================================

  const posX = geometry?.positionX ?? 0
  const posY = geometry?.positionY ?? 0
  const posZ = geometry?.positionZ ?? 0
  const finalWidth = geometry?.width ?? width
  const finalDepth = geometry?.height ?? depth // height maps to depth for plane
  const rotX = geometry?.rotationX ?? -Math.PI / 2
  const rotY = geometry?.rotationY ?? 0
  const rotZ = geometry?.rotationZ ?? 0

  console.log('[SeaPlane] Creating water with geometry:', {
    posX, posY, posZ,
    finalWidth, finalDepth,
    rotX, rotY, rotZ,
    useThreeJsWater
  })

  if (useThreeJsWater) {
    // Cap water size to prevent horizon "wall" illusion from excessive perspective
    const cappedWidth = Math.min(finalWidth, 4000)
    const cappedDepth = Math.min(finalDepth, 4000)

    // Use Three.js Water shader for realistic animated water
    // Create the geometry WITHOUT pre-rotation - Water handles orientation internally
    // Reduced subdivision (128x128) for better performance - still smooth enough
    const waterGeometry = new THREE.PlaneGeometry(cappedWidth, cappedDepth, 128, 128)

    const water = new Water(waterGeometry, {
      textureWidth: 1024, // Reduced from 2048 for performance
      textureHeight: 1024,
      waterNormals: new THREE.TextureLoader().load(
        'https://threejs.org/examples/textures/waternormals.jpg',
        (texture) => {
          texture.wrapS = texture.wrapT = THREE.RepeatWrapping
        }
      ),
      sunDirection: new THREE.Vector3(0.5, 0.8, 0.3).normalize(),
      sunColor: 0xffffff,
      waterColor: new THREE.Color(waterColor).getHex(),
      distortionScale: 3.7,
      fog: false,
      alpha: 1.0,
    })

    // Rotate the Water object to make it horizontal (not the geometry)
    water.rotation.x = -Math.PI / 2

    // Position water at the correct height
    water.position.set(posX, posY, posZ)

    console.log('[SeaPlane] Water created with capped size:', cappedWidth, 'x', cappedDepth)

    const update = (elapsed: number) => {
      if (water.material && (water.material as any).uniforms) {
        (water.material as any).uniforms.time.value = elapsed / 1000.0
      }
    }

    const setColors = ({ shallowColor }: SeaColors) => {
      try {
        if (water.material && (water.material as any).uniforms) {
          (water.material as any).uniforms.waterColor.value = new THREE.Color(shallowColor)
        }
      } catch (e) {
        console.warn('Failed to set water color:', e)
      }
    }

    return { mesh: water, update, setColors }
  } else {
    // Simple flat water material
    const planeGeometry = new THREE.PlaneGeometry(finalWidth, finalDepth, 1, 1)
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(waterColor),
      metalness: 0.05,
      roughness: 0.65,
      side: THREE.DoubleSide,
    })

    const mesh = new THREE.Mesh(planeGeometry, material)
    mesh.rotation.set(rotX, rotY, rotZ)
    mesh.position.set(posX, posY, posZ)
    mesh.receiveShadow = true

    const update = (_elapsed: number) => {
      // no-op for flat sea
    }

    const setColors = ({ shallowColor }: SeaColors) => {
      try {
        (material as THREE.MeshStandardMaterial).color.set(shallowColor)
      } catch (e) {
        console.warn('Failed to set water color:', e)
      }
    }

    return { mesh, update, setColors }
  }
}

export default createSeaPlane
