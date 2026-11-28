import { architectureDirections } from '../blocks/geometry'
import { architectureBlocks } from '../blocks/definitions/architecture/catalog'
import { ArchitecturalBlock, Slab } from '../blocks/families/architectural-block'
import type { BlockReader, Vec3 } from './grid'

export { architectureBlocks, Slab }
export { architectureCategories } from '../blocks/families/architectural-block'
export type { ArchitecturalBlock as ArchitectureBlock }
export { architectureDirections }

export const architectureStates = new Map(architectureBlocks.flatMap(block =>
  Array.from({ length: block.stateCount }, (_, offset) => [block.id + offset, block.orientation(offset)] as const)))

interface PlacementSite { cell: Vec3; face: Vec3; read: BlockReader; height?: number }

function gateAxis([x, y, z]: Vec3, read: BlockReader, preferred: number) {
  const fence = (id: number) => Number(architectureStates.get(id)?.block.form === 'fence')
  const acrossX = fence(read(x - 1, y, z)) + fence(read(x + 1, y, z))
  const acrossZ = fence(read(x, y, z - 1)) + fence(read(x, y, z + 1))
  return acrossX === acrossZ ? preferred : Number(acrossZ > acrossX)
}

function ladderDirection({ cell: [x, y, z], face: [dx, dy, dz], read }: PlacementSite, preferred: number) {
  if (dx || dz) return architectureDirections.findIndex(([sx, sz]) => sx === -dx && sz === -dz)
  const other = architectureStates.get(read(x, y - dy, z))
  return other?.block.form === 'ladder' ? other.direction : preferred
}

export function architecturePlacement(id: number, facing: number, site?: PlacementSite) {
  const variant = architectureStates.get(id)
  if (!variant) return id
  const { block } = variant
  if (block.design.placement) return block.id + block.design.placement(facing)
  if (block.form === 'gate') return block.id + (site ? gateAxis(site.cell, site.read, facing % 2) : facing % 2)
  if (block.form === 'ladder') return block.id + (site ? ladderDirection(site, facing) : facing)
  if (block.form === 'slab') {
    const vertical = site?.face[1] ?? 0
    return block.id + (vertical < 0 || (!vertical && (site?.height ?? 0) >= .5) ? Slab.Upper : Slab.Lower)
  }
  if (block.form === 'quarter') {
    const vertical = site?.face[1] ?? 0
    if (vertical > 0) return block.id
    if (vertical < 0) return block.id + 3
    return block.id + Math.min(3, Math.floor((site?.height ?? 0) * 4))
  }
  return block.id + (block.form === 'stairs' || block.form === 'roof' ? facing : block.form === 'window' ? facing % 2 : 0)
}

export function joinedSlab(held: number, target: number, vertical: number) {
  const state = architectureStates.get(target)
  if (state?.block.form === 'slab' && state.block.id === held &&
    ((state.direction === Slab.Lower && vertical === 1) || (state.direction === Slab.Upper && vertical === -1))) {
    return held + Slab.Full
  }
}

export function toggledGate(id: number): number | undefined {
  const state = architectureStates.get(id)
  if (state?.block.form === 'gate') return state.block.id + state.direction + (state.open ? 0 : 2)
}

export function connectsFence(id: number, direction: number) {
  const state = architectureStates.get(id)
  return state?.block.form === 'fence' || (state?.block.form === 'gate' && state.direction !== direction % 2)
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

export function architectureShape(id: number, connections = 0, mesh = false) {
  const state = architectureStates.get(id)
  return state?.block.shape(state, connections, mesh)
}
