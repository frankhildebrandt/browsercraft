import { architectureDirections, architectureStates, connectsFence } from './architecture-blocks'
import { gates, ladders, oriented, transpose } from './ladder-gate-shapes'
import type { Box } from './construction'
import type { BlockReader, Vec3 } from './grid'


const pane: Box = [[0, 0, .42], [1, 1, .58]]
const windows: readonly Box[][] = [[pane], [transpose(pane)]]
const slabs: readonly Box[][] = [
  [[[0, 0, 0], [1, .5, 1]]],
  [[[0, .5, 0], [1, 1, 1]]],
  [[[0, 0, 0], [1, 1, 1]]],
]
const frame: readonly Box[] = [
  [[0, 0, .42], [1, .1, .58]], [[0, .90, .42], [1, 1, .58]],
  [[0, .1, .42], [.10, .90, .58]], [[.90, .1, .42], [1, .90, .58]],
  [[.473, .1, .445], [.527, .9, .555]], [[.10, .475, .445], [.473, .525, .555]],
  [[.527, .475, .445], [.90, .525, .555]],
]
export const windowFrame = [frame, frame.map(transpose)]

const stairs = architectureDirections.map(([dx, dz]): Box[] => {
  const [x0, x1] = dx ? dx > 0 ? [.5, 1] : [0, .5] : [0, 1]
  const [z0, z1] = dz ? dz > 0 ? [.5, 1] : [0, .5] : [0, 1]
  const low: Box = dx
    ? [[1 - x1, 0, 0], [1 - x0, .5, 1]]
    : [[0, 0, 1 - z1], [1, .5, 1 - z0]]
  return [low, [[x0, 0, z0], [x1, .5, z1]], [[x0, .5, z0], [x1, 1, z1]]]
})

const post: Box = [[.36, 0, .36], [.64, 1, .64]]
function rail(direction: number, bottom: number, top: number): Box {
  const box: Box = direction === 0 || direction === 3
    ? [[.427, bottom, .64], [.573, top, 1]] : [[.427, bottom, 0], [.573, top, .36]]
  return oriented(box, direction)
}

// Connections use authoritative neighboring voxels, including across chunk seams.
export function fenceLinks([x, y, z]: Vec3, read: BlockReader, solidWall: (id: number) => boolean) {
  let mask = 0
  for (const [i, [dx, dz]] of architectureDirections.entries()) {
    const neighbor = read(x + dx, y, z + dz)
    if (solidWall(neighbor) || connectsFence(neighbor, i)) mask |= 1 << i
  }
  return mask
}

const fenceParts = Array.from({ length: 16 }, (_, mask) => ({
  mesh: [post, ...architectureDirections.flatMap((_, i) => mask & (1 << i) ? [rail(i, .25, .39), rail(i, .69, .83)] : [])],
  collision: [post, ...architectureDirections.flatMap((_, i) => mask & (1 << i) ? [rail(i, 0, .88)] : [])],
}))

export function architectureShape(id: number, connections = 0, mesh = false): readonly Box[] | undefined {
  const entry = architectureStates.get(id)
  if (!entry) return
  if (entry.block.form === 'stairs') return stairs[entry.direction]
  if (entry.block.form === 'slab') return slabs[entry.direction]
  if (entry.block.form === 'roof') return
  if (entry.block.form === 'window') return windows[entry.direction]
  if (entry.block.form === 'ladder') return mesh ? ladders[entry.direction].mesh : ladders[entry.direction].grip
  if (entry.block.form === 'gate') {
    const gate = gates[entry.direction]
    return entry.open ? mesh ? gate.openMesh : gate.openColliders : mesh ? gate.closedMesh : gate.closedColliders
  }
  return mesh ? fenceParts[connections].mesh : fenceParts[connections].collision
}
