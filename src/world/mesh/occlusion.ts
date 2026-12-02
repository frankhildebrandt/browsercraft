import { blocks } from '../../blocks/catalog'
import { architectureStates } from '../architecture-blocks'
import { AREA, SIZE } from '../grid'
import type { BlockReader } from '../grid'
import { FACES } from './surface-buffer'

const OCCLUDES = Uint8Array.from(blocks, block => Number(block?.occludes ?? false))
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

export function boundaryFaces(x: number, y: number, z: number) {
  const last = SIZE - 1
  return (x === 0 ? 1 : x === last ? 2 : 0) | (z === 0 ? 4 : z === last ? 8 : 0) | (y === last ? 16 : y === 0 ? 32 : 0)
}

/** A solid section can only contribute geometry on its exposed outer sides. */
export function solidSectionFaces(surface: Uint16Array, offset: number, base: number, read: BlockReader, dense = true) {
  if (surface[offset] === 0) {
    // Tall columns can contain whole sections of sky below their first roof.
    for (let i = offset + 1; i < offset + SIZE * AREA; i++) if (surface[i]) return undefined
    return 0
  }
  for (let index = offset; index < offset + SIZE * AREA; index++) {
    if (!OCCLUDES[surface[index]]) return undefined
  }
  return exposedSectionFaces(base, read, dense ? surface : undefined)
}

/** Find the outer sides that may contribute faces, without visiting the solid interior. */
export function exposedSectionFaces(base: number, read: BlockReader, surface?: Uint16Array) {
  let open = 0
  for (let direction = 0; direction < FACES.length; direction++) {
    const [dx, dy, dz] = FACES[direction].normal
    const edge = dx + dy + dz < 0 ? -1 : SIZE
    const vertical = base + edge
    const plane = vertical * AREA
    const denseCap = dy && surface && plane >= 0 && plane + AREA <= surface.length
    face: for (let v = 0; v < SIZE; v++) {
      for (let u = 0; u < SIZE; u++) {
        const adjacent = denseCap ? surface![plane + v * SIZE + u] :
          read(dx ? edge : u, dy ? vertical : base + (dx ? u : v), dz ? edge : v)
        if (OCCLUDES[adjacent]) continue
        open |= 1 << direction
        break face
      }
    }
  }
  return open
}
