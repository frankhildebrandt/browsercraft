import { blocks } from '../../blocks/catalog'
import { architectureStates } from '../architecture-blocks'
import { FACES } from './surface-buffer'

export const OCCLUDES = Uint8Array.from(blocks, block => Number(block?.occludes ?? false))
const paneFaces = new Uint8Array(blocks.length)
const partial = new Uint8Array(blocks.length)
for (const [id, { block, direction }] of architectureStates) {
  const pane = block.design.glass?.panes[direction]
  if (pane) {
    const axis = pane.normal.findIndex(value => value !== 0)
    for (const [index, face] of FACES.entries()) {
      if (face.normal[axis]) paneFaces[id] |= 1 << index
    }
  }
  if (block.design.coversFace) partial[id] = 1
}

/** Return whether the neighbor fills the entire boundary in the given direction. */
export function hidesFace(neighbor: number, normal: readonly number[]) {
  if (OCCLUDES[neighbor]) return true
  if (!partial[neighbor]) return false
  const state = architectureStates.get(neighbor)!
  return state.block.design.coversFace!(state.direction, normal)
}

/** The pane itself supplies the optical boundary between a flooded cell and a dry room. */
export function waterMeetsPane(neighbor: number, direction: number) {
  return (paneFaces[neighbor] & (1 << direction)) !== 0
}
