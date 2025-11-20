/**
 * Layout do Porto - Posições predefinidas
 */

// Posições das docas ao redor do porto com orientação (rotação Y)
// Cada entrada é [x, z, rotationY]
export const DOCK_POSITIONS: Array<[number, number]> = [
  // positions around a larger square port (x, z)
  [0, -160],
  [80, -160],
  [160, -40],
  [160, 40],
  [80, 160],
  [0, 160],
  [-160, 40],
  [-160, -40],
]

// Returns [x, z, rotationY] where rotationY makes the dock perpendicular
// to the radial direction (i.e., dock extends toward/away from center)
export const getDockPosition = (index: number): [number, number, number] => {
  const [x, z] = DOCK_POSITIONS[index % DOCK_POSITIONS.length]
  // Choose rotation so the dock is parallel to the nearest port edge:
  // - if |x| > |z| the dock lies on left/right edge -> rotate 90deg (align along Z)
  // - otherwise it lies on top/bottom edge -> rotate 0deg (align along X)
  const rotationY = Math.abs(x) > Math.abs(z) ? Math.PI / 2 : 0
  return [x, z, rotationY]
}
