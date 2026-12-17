import { blocks } from '../blocks/catalog'
import { Block } from './block-ids'
import type { BlockReader } from './grid'
import { CARDINALS, isWater } from './water-level'

const porous = Uint8Array.from(blocks, block => {
  if (!block || block.occludes) return 0
  return block.aquatic || block.parts || (block.design && !block.design.glass) ? 1 : 0
})

/** Submerge open fittings and recessed reef life without flooding exposed ledges or air pockets. */
export function floodedReefOrnament(id: number, read: BlockReader, x: number, y: number, z: number) {
  if (!porous[id]) return false
  const above = read(x, y + 1, z)
  if (above === Block.Air || read(x, y - 1, z) === Block.Air) return false
  let wet = isWater(above)
  for (const [dx, dz] of CARDINALS) {
    const neighbor = read(x + dx, y, z + dz)
    if (neighbor === Block.Air) return false
    if (isWater(neighbor)) wet = true
  }
  return wet
}
