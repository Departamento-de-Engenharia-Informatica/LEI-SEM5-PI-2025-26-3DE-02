/**
 * Componente WarehouseModel - Modelo 3D de um armazém
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'
import { Model3DProps } from '@/types/port3d'
import { createTextSprite } from './utils/textSprite'

interface WarehouseModelProps extends Model3DProps {
  capacity?: number
  currentLoad?: number
  unitLabel?: string
}

export interface WarehouseModelInstance {
  object: THREE.Group
  onHover?: (hovered: boolean) => void
}

const getLoadColor = (percentage: number) => {
  if (percentage >= 90) return '#F44336'
  if (percentage >= 70) return '#FF9800'
  return '#4CAF50'
}

const createWarehouseModel = ({
  position,
  dimensions,
  color,
  label,
  capacity = 1000,
  currentLoad = 500,
  unitLabel = 't',
}: WarehouseModelProps): WarehouseModelInstance => {
  const group = new THREE.Group()
  group.position.set(position[0], position[1], position[2])

  const loadPercentage = Math.min((currentLoad / capacity) * 100, 100)
  const loadColor = new THREE.Color(getLoadColor(loadPercentage))

  const shellMaterial = new THREE.MeshStandardMaterial({
    color: '#9A9A9A',
    metalness: 0.35,
    roughness: 0.65,
  })
  const shellGeometry = new THREE.BoxGeometry(dimensions[0], dimensions[1], dimensions[2])
  const shell = new THREE.Mesh(shellGeometry, shellMaterial)
  shell.castShadow = true
  shell.receiveShadow = true
  group.add(shell)

  const stripeColors = ['#9E9E9E', '#ABABAB']
  ;[0.3, 0, -0.3].forEach((offset, index) => {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, dimensions[1] * 0.25, dimensions[2] * 0.95),
      new THREE.MeshStandardMaterial({ color: stripeColors[index % stripeColors.length], metalness: 0.5, roughness: 0.6 })
    )
    stripe.position.set(dimensions[0] / 2 + 0.05, offset * dimensions[1], 0)
    stripe.castShadow = true
    group.add(stripe)
  })

  const roofGroup = new THREE.Group()
  roofGroup.position.set(0, dimensions[1] / 2 + 0.1, 0)
  const roofMaterial = new THREE.MeshStandardMaterial({ color: '#8B0000', metalness: 0.6, roughness: 0.4 })
  const leftRoof = new THREE.Mesh(new THREE.BoxGeometry(dimensions[0] / 2 + 0.5, 0.15, dimensions[2] * 1.05), roofMaterial)
  leftRoof.position.set(-dimensions[0] / 4, 1.5, 0)
  leftRoof.rotation.z = Math.PI / 6
  leftRoof.castShadow = true
  roofGroup.add(leftRoof)
  const rightRoof = leftRoof.clone()
  rightRoof.position.set(dimensions[0] / 4, 1.5, 0)
  rightRoof.rotation.z = -Math.PI / 6
  roofGroup.add(rightRoof)
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, dimensions[2] * 1.1), new THREE.MeshStandardMaterial({ color: '#5A0000', metalness: 0.7, roughness: 0.3 }))
  ridge.position.set(0, 2.5, 0)
  ridge.castShadow = true
  roofGroup.add(ridge)
  group.add(roofGroup)

  const gateGroup = new THREE.Group()
  gateGroup.position.set(dimensions[0] / 2 + 0.06, -dimensions[1] / 4, 0)
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.15, dimensions[1] / 2, dimensions[2] / 2.5), new THREE.MeshStandardMaterial({ color: '#404040', metalness: 0.6, roughness: 0.5 }))
  gateFrame.castShadow = true
  gateGroup.add(gateFrame)
  ;[-0.3, -0.1, 0.1, 0.3].forEach((y) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, dimensions[2] / 2.5), new THREE.MeshStandardMaterial({ color: '#505050', metalness: 0.7, roughness: 0.4 }))
    slat.position.set(0.02, y * (dimensions[1] / 2), 0)
    gateGroup.add(slat)
  })
  group.add(gateGroup)

  ;[-1, 1].forEach((side) => {
    ;[-dimensions[2] / 3, 0, dimensions[2] / 3].forEach((z) => {
      const windowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, dimensions[1] / 5, dimensions[2] / 8),
        new THREE.MeshStandardMaterial({ color: '#4A90E2', transparent: true, opacity: 0.4, metalness: 0.9, roughness: 0.1 })
      )
      windowMesh.position.set(side * (dimensions[0] / 2 + 0.06), dimensions[1] / 4, z)
      windowMesh.castShadow = true
      group.add(windowMesh)
    })
  })

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 3, 8), new THREE.MeshStandardMaterial({ color: '#696969', metalness: 0.5, roughness: 0.5 }))
  chimney.position.set(dimensions[0] / 3, dimensions[1] / 2 + 3.5, dimensions[2] / 3)
  chimney.castShadow = true
  group.add(chimney)

  const hvacUnit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1), new THREE.MeshStandardMaterial({ color: '#A9A9A9', metalness: 0.4, roughness: 0.6 }))
  hvacUnit.position.set(-dimensions[0] / 3, dimensions[1] / 2 + 0.8, dimensions[2] / 3)
  hvacUnit.castShadow = true
  group.add(hvacUnit)

  if (loadPercentage > 30) {
    const stacks = Math.min(Math.floor(loadPercentage / 20), 4)
    for (let layer = 0; layer < stacks; layer += 1) {
      const layerGroup = new THREE.Group()
      layerGroup.position.set(0, -dimensions[1] / 2 + layer * 1.2 + 0.6, 0)
      ;[-1.5, 0, 1.5].forEach((x, index) => {
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshStandardMaterial({ color: ['#8B4513', '#CD853F', '#DEB887'][index], metalness: 0.1, roughness: 0.9 })
        )
        crate.position.set(x, 0, 0)
        crate.castShadow = true
        layerGroup.add(crate)
      })
      group.add(layerGroup)
    }
  }

  ;[dimensions[0] / 3, -dimensions[0] / 3].forEach((x) => {
    const lampGroup = new THREE.Group()
    lampGroup.position.set(x, dimensions[1] / 2 + 0.5, dimensions[2] / 2 + 0.3)
    const lampSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#FFE4B5', emissive: '#FFE4B5', emissiveIntensity: 0.6 })
    )
    lampGroup.add(lampSphere)
    const lampLight = new THREE.PointLight('#FFE4B5', 8, 15)
    lampGroup.add(lampLight)
    group.add(lampGroup)
  })

  if (label) {
    const labelSprite = createTextSprite(label, { fontSize: 54, scale: 0.01 })
    labelSprite.position.set(0, dimensions[1] + 4, 0)
    group.add(labelSprite)
  }

  const loadSprite = createTextSprite(`${loadPercentage.toFixed(0)}% (${currentLoad}/${capacity} ${unitLabel})`, {
    fontSize: 38,
    scale: 0.009,
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: loadColor.getStyle(),
  })
  loadSprite.position.set(0, dimensions[1] + 5.5, 0)
  loadSprite.visible = false
  group.add(loadSprite)

  const ledPanel = new THREE.Group()
  ledPanel.position.set(dimensions[0] / 2 + 0.2, dimensions[1] / 3, 0)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2, dimensions[2] * 0.3), new THREE.MeshStandardMaterial({ color: '#1A1A1A', metalness: 0.8, roughness: 0.2 }))
  frame.castShadow = true
  ledPanel.add(frame)
  const displayMaterial = new THREE.MeshStandardMaterial({ color: loadColor, emissive: loadColor, emissiveIntensity: 0.7 })
  const display = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.8, dimensions[2] * 0.28), displayMaterial)
  display.position.set(0.06, 0, 0)
  ledPanel.add(display)
  const progressMaterial = new THREE.MeshStandardMaterial({ color: '#00FF00', emissive: '#00FF00', emissiveIntensity: 0.9 })
  const progressHeight = 1.8 * (loadPercentage / 100)
  const progress = new THREE.Mesh(new THREE.BoxGeometry(0.04, progressHeight, dimensions[2] * 0.25), progressMaterial)
  progress.position.set(0.08, -0.9 + progressHeight / 2, 0)
  ledPanel.add(progress)
  group.add(ledPanel)

  const setHover = (hovered: boolean) => {
    shellMaterial.color.set(hovered ? '#D4D4D4' : '#B0B0B0')
    loadSprite.visible = hovered
  }

  return {
    object: group,
    onHover: setHover,
  }
}

export default createWarehouseModel
