import type { BlockUseLink } from '../blocks/block-type'
import type { BlockTransition } from './block-change'
import type { Vec3 } from './grid'

/** The states one use changes together: the block itself and every block linked to it, which must match first. */
export function useTransitions(cell: Vec3, block: number, next: number, links: readonly BlockUseLink[] = []): BlockTransition[] {
  const [x, y, z] = cell
  return [
    { cell, from: block, block: next },
    ...links.map(({ offset: [dx, dy, dz], from, to }): BlockTransition => ({ cell: [x + dx, y + dy, z + dz], from, block: to })),
  ]
}
