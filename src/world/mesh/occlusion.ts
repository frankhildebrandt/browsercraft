import { blocks } from '../../blocks/catalog'
import { architectureDirections, architectureStates, Slab } from '../architecture-blocks'
import { AREA, SIZE } from '../grid'
import type { BlockReader } from '../grid'
import { FACES } from './surface-buffer'

const OCCLUDES = Uint8Array.from(blocks, block => Number(block?.occludes ?? false))
const partial = new Uint8Array(blocks.length)
for (const [id, { block }] of architectureStates) {
  if (block.form === 'slab' || block.form === 'roof') partial[id] = 1
}

/** Return whether the neighbor fills the entire boundary in the given direction. */
export function hidesFace(neighbor: number, [dx, dy, dz]: number[]) {
  if (OCCLUDES[neighbor]) return true
  if (!partial[neighbor]) return false
  const state = architectureStates.get(neighbor)
  if (state?.block.form === 'slab') return dy !== 0 && state.direction === (dy > 0 ? Slab.Lower : Slab.Upper)
  if (state?.block.form !== 'roof') return false
  const [rx, rz] = architectureDirections[state.direction]
  return dy > 0 || (dy === 0 && dx === -rx && dz === -rz)
}

export function boundaryFaces(x: number, y: number, z: number) {
  const last = SIZE - 1
  return (x === 0 ? 1 : x === last ? 2 : 0) | (z === 0 ? 4 : z === last ? 8 : 0) | (y === last ? 16 : y === 0 ? 32 : 0)
}

/** A solid section can only contribute geometry on its exposed outer sides. */
export function solidSectionFaces(surface: Uint16Array, offset: number, base: number, read: BlockReader) {
  for (let index = offset; index < offset + SIZE * AREA; index++) {
    if (!OCCLUDES[surface[index]]) return undefined
  }
  let open = 0
  for (let direction = 0; direction < FACES.length; direction++) {
    const [dx, dy, dz] = FACES[direction].normal
    const edge = dx + dy + dz < 0 ? -1 : SIZE
    const vertical = base + edge
    const plane = vertical * AREA
    const denseCap = dy && plane >= 0 && plane + AREA <= surface.length
    face: for (let v = 0; v < SIZE; v++) {
      for (let u = 0; u < SIZE; u++) {
        const adjacent = denseCap ? surface[plane + v * SIZE + u] :
          read(dx ? edge : u, dy ? vertical : base + (dx ? u : v), dz ? edge : v)
        if (OCCLUDES[adjacent]) continue
        open |= 1 << direction
        break face
      }
    }
  }
  return open
}
