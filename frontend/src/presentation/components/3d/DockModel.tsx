/**
 * Componente DockModel - Modelo 3D de uma doca (cais)
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'

interface DockModelProps extends Model3DProps {
  status?: 'available' | 'occupied' | 'maintenance'
}

export interface DockModelInstance {
  object: THREE.Group
  onHover?: (hovered: boolean) => void
}

const statusColors: Record<string, string> = {
  available: '#4CAF50',
  occupied: '#FF9800',
  maintenance: '#F44336',
}

/**
 * Cria a doca como um THREE.Group independente.
 */
const createDockModel = ({ position, dimensions, color, label, status = 'available' }: DockModelProps): DockModelInstance => {
  const group = new THREE.Group()
  group.position.set(position[0], position[1], position[2])

  const dockGeometry = new THREE.BoxGeometry(dimensions[0], dimensions[1], dimensions[2])
  const dockMaterial = new THREE.MeshStandardMaterial({
    color: '#3d3d3d',
    metalness: 0.15,
    roughness: 0.85,
    map: undefined,
    normalScale: new THREE.Vector2(1, 1),
  })
  const dockMesh = new THREE.Mesh(dockGeometry, dockMaterial)
  dockMesh.castShadow = true
  dockMesh.receiveShadow = true
  group.add(dockMesh)

  const baseStatusColor = new THREE.Color(statusColors[status] ?? color)
  const statusMaterial = new THREE.MeshStandardMaterial({
    color: baseStatusColor,
    emissive: baseStatusColor,
    emissiveIntensity: 0.4,
    metalness: 0.3,
    roughness: 0.6,
  })

  const statusBarGeometry = new THREE.BoxGeometry(dimensions[0] * 0.9, 0.1, dimensions[2] * 0.2)
  const statusBar = new THREE.Mesh(statusBarGeometry, statusMaterial)
  statusBar.position.set(0, dimensions[1] / 2 + 0.05, 0)
  group.add(statusBar)

  const hoverColor = new THREE.Color('#FFFF00')

  const bollardPositions: Array<[number, number, number]> = [
    [dimensions[0] / 2 - 1, 0, dimensions[2] / 2 - 1],
    [dimensions[0] / 2 - 1, 0, -dimensions[2] / 2 + 1],
    [-dimensions[0] / 2 + 1, 0, dimensions[2] / 2 - 1],
    [-dimensions[0] / 2 + 1, 0, -dimensions[2] / 2 + 1],
  ]

  bollardPositions.forEach((pos) => {
    const holder = new THREE.Group()
    holder.position.set(pos[0], pos[1], pos[2])

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.5, 2, 12),
      new THREE.MeshStandardMaterial({ color: '#2C2C2C', metalness: 0.8, roughness: 0.3 })
    )
    base.position.set(0, dimensions[1] / 2 + 1, 0)
    base.castShadow = true
    holder.add(base)

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.15, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.9, roughness: 0.2 })
    )
    ring.position.set(0, dimensions[1] / 2 + 2.2, 0)
    ring.castShadow = true
    holder.add(ring)

    group.add(holder)
  })

  const railing = new THREE.Group()
  railing.position.set(0, dimensions[1] / 2 + 0.8, dimensions[2] / 2)
  const railingMaterial = new THREE.MeshStandardMaterial({ color: '#FFA500', metalness: 0.7, roughness: 0.3 })
  const horizontal = new THREE.Mesh(new THREE.BoxGeometry(dimensions[0] * 0.95, 0.1, 0.1), railingMaterial)
  horizontal.castShadow = true
  railing.add(horizontal)
  ;[-dimensions[0] / 3, 0, dimensions[0] / 3].forEach((x) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 8), railingMaterial)
    pole.position.set(x, -0.4, 0)
    pole.castShadow = true
    railing.add(pole)
  })
  group.add(railing)

  const crane = new THREE.Group()
  crane.position.set(-dimensions[0] / 3, dimensions[1] / 2, 0)
  const craneBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 1.2, 2, 8),
    new THREE.MeshStandardMaterial({ color: '#FFD700', metalness: 0.6, roughness: 0.4 })
  )
  craneBase.castShadow = true
  crane.add(craneBase)

  const craneTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 8, 0.6),
    new THREE.MeshStandardMaterial({ color: '#FFD700', metalness: 0.6, roughness: 0.4 })
  )
  craneTower.position.set(0, 5, 0)
  craneTower.castShadow = true
  crane.add(craneTower)

  const craneArm = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.4, 0.4),
    new THREE.MeshStandardMaterial({ color: '#FF8C00', metalness: 0.7, roughness: 0.3 })
  )
  craneArm.position.set(3, 8.5, 0)
  craneArm.rotation.z = -Math.PI / 12
  craneArm.castShadow = true
  crane.add(craneArm)

  const craneCable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 7, 6),
    new THREE.MeshStandardMaterial({ color: '#1C1C1C', metalness: 0.9, roughness: 0.1 })
  )
  craneCable.position.set(4, 5, 0)
  craneCable.castShadow = true
  crane.add(craneCable)

  group.add(crane)

  const lampPositions = [dimensions[0] / 4, -dimensions[0] / 4]
  lampPositions.forEach((x) => {
    const lamp = new THREE.Group()
    lamp.position.set(x, dimensions[1] / 2, -dimensions[2] / 2 + 0.5)

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.2, 6, 8),
      new THREE.MeshStandardMaterial({ color: '#4A4A4A', metalness: 0.5, roughness: 0.5 })
    )
    pole.castShadow = true
    lamp.add(pole)

    const bulbMaterial = new THREE.MeshStandardMaterial({
      color: '#FFFFAA',
      emissive: '#FFFFAA',
      emissiveIntensity: status === 'available' ? 0.8 : 0.2,
    })
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), bulbMaterial)
    bulb.position.set(0, 3.5, 0)
    lamp.add(bulb)

    const bulbLight = new THREE.PointLight('#FFFFAA', status === 'available' ? 15 : 5, 20)
    bulbLight.position.set(0, 3.5, 0)
    lamp.add(bulbLight)

    group.add(lamp)
  })

  if (label) {
    const labelSprite = createTextSprite(label, { fontSize: 64, scale: 0.012 })
    labelSprite.position.set(0, dimensions[1] + 2, 0)
    group.add(labelSprite)
  }

  let indicatorMaterial: THREE.MeshStandardMaterial | null = null

  if (status) {
    const indicatorGroup = new THREE.Group()
    indicatorGroup.position.set(dimensions[0] / 2 - 1, dimensions[1] / 2 + 2, 0)

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 2, 8),
      new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.6, roughness: 0.4 })
    )
    pillar.castShadow = true
    indicatorGroup.add(pillar)

    indicatorMaterial = new THREE.MeshStandardMaterial({
      color: baseStatusColor,
      emissive: baseStatusColor,
      emissiveIntensity: 0.8,
    })
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), indicatorMaterial)
    globe.position.set(0, 1.2, 0)
    indicatorGroup.add(globe)

    const globeLight = new THREE.PointLight(baseStatusColor, 10, 15)
    globeLight.position.set(0, 1.2, 0)
    indicatorGroup.add(globeLight)

    group.add(indicatorGroup)
  }

  const setHoverState = (isHovered: boolean) => {
    const targetColor = isHovered ? hoverColor : baseStatusColor
    statusMaterial.color.set(targetColor)
    statusMaterial.emissive.set(targetColor)
    if (indicatorMaterial) {
      indicatorMaterial.color.set(targetColor)
      indicatorMaterial.emissive.set(targetColor)
    }
  }

  return {
    object: group,
    onHover: setHoverState,
  }
}

export default createDockModel
