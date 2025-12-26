import * as THREE from 'three'

interface STSCraneModelProps {
    position: [number, number, number]
    rotation?: number
    color?: string
}

export interface STSCraneModelInstance {
    object: THREE.Group
    update?: (elapsed: number) => void
}

export const createSTSCraneModel = ({
    position,
    rotation = 0,
    color = '#FFD700', // Yellow/Gold is common for cranes
}: STSCraneModelProps): STSCraneModelInstance => {
    const group = new THREE.Group()
    group.position.set(position[0], position[1], position[2])
    group.rotation.y = rotation

    const mainColor = new THREE.Color(color)
    const material = new THREE.MeshStandardMaterial({
        color: mainColor,
        metalness: 0.7,
        roughness: 0.3,
    })

    const darkMaterial = new THREE.MeshStandardMaterial({
        color: '#333333',
        metalness: 0.8,
        roughness: 0.2,
    })

    // Reduced portal dimensions
    const legHeight = 8
    const legThickness = 0.4
    const portalWidth = 3
    const portalDepth = 4

    // 1. Legs (4 legs forming a portal)
    const legPositions = [
        [-portalWidth / 2, legHeight / 2, -portalDepth / 2],
        [portalWidth / 2, legHeight / 2, -portalDepth / 2],
        [-portalWidth / 2, legHeight / 2, portalDepth / 2],
        [portalWidth / 2, legHeight / 2, portalDepth / 2],
    ]

    legPositions.forEach(pos => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(legThickness, legHeight, legThickness), material)
        leg.position.set(pos[0], pos[1], pos[2])
        leg.castShadow = true
        leg.receiveShadow = true
        group.add(leg)
    })

    // 2. Main Platform (on top of legs)
    const platform = new THREE.Mesh(new THREE.BoxGeometry(portalWidth + 0.5, 0.5, portalDepth + 0.5), material)
    platform.position.y = legHeight + 0.25
    platform.castShadow = true
    platform.receiveShadow = true
    group.add(platform)

    // 3. Machine House (on top of platform)
    const machineHouse = new THREE.Mesh(new THREE.BoxGeometry(portalWidth - 0.5, 1.5, 2), material)
    machineHouse.position.set(0, legHeight + 1.25, portalDepth / 4)
    machineHouse.castShadow = true
    group.add(machineHouse)

    // 4. Main Boom (Horizontal arm)
    const boomLength = 18
    const boomWidth = 1
    const boomHeight = 0.8
    const boom = new THREE.Mesh(new THREE.BoxGeometry(boomWidth, boomHeight, boomLength), material)
    // Position so it extends mostly forward (-Z direction, towards water)
    boom.position.set(0, legHeight + 0.6, -boomLength / 2 + portalDepth / 2)
    boom.castShadow = true
    group.add(boom)

    // 5. Backreach (Counterweight arm)
    const backreachLength = 6
    const backreach = new THREE.Mesh(new THREE.BoxGeometry(boomWidth, boomHeight, backreachLength), material)
    backreach.position.set(0, legHeight + 0.6, backreachLength / 2 + portalDepth / 2)
    backreach.castShadow = true
    group.add(backreach)

    // 6. Trolley (moves along the boom)
    const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 1.2), darkMaterial)
    trolley.position.y = legHeight + 0.1
    group.add(trolley)

    // 7. Spreader (the clamp that picks containers)
    const spreader = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 1.5), darkMaterial)
    spreader.position.y = legHeight - 1
    group.add(spreader)

    // 8. Cables (simplified)
    const cableLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3), darkMaterial)
    cableLeft.position.set(-0.2, legHeight - 0.5, 0)
    group.add(cableLeft)

    const cableRight = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3), darkMaterial)
    cableRight.position.set(0.2, legHeight - 0.5, 0)
    group.add(cableRight)

    // Animation: trolley movement
    const update = (elapsed: number) => {
        // Oscillate trolley back and forth along the boom
        const range = (boomLength - portalDepth) * 0.8
        const zPos = Math.sin(elapsed * 0.5) * (range / 2) - (range / 2) + portalDepth / 2
        trolley.position.z = zPos
        spreader.position.z = zPos
        cableLeft.position.z = zPos
        cableRight.position.z = zPos

        // Oscillate spreader height slightly
        const heightRange = 4
        const yOffset = Math.sin(elapsed * 0.7) * (heightRange / 2)
        const baseSpreaderY = legHeight - 2
        spreader.position.y = baseSpreaderY + yOffset

        // Adjust cable length to reach spreader
        const cableLen = legHeight - (baseSpreaderY + yOffset) + 0.25
        cableLeft.scale.y = cableLen / 3
        cableLeft.position.y = legHeight - (cableLen / 2)
        cableRight.scale.y = cableLen / 3
        cableRight.position.y = legHeight - (cableLen / 2)
    }

    return {
        object: group,
        update,
    }
}
