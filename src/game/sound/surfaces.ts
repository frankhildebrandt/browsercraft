import { blockAudioProfiles } from '../../blocks/block-audio'
import { blockRegistry, isSolid } from '../../blocks/catalog'
import { UNKNOWN, type BlockReader, type Vec3 } from '../../world/grid'
import { isWater } from '../../world/water-level'
import { bodyIntersectsBlock } from '../player'

export function blockAudio(id: number) {
  return isWater(id) ? blockAudioProfiles.water : blockRegistry.audioById[id] ?? blockAudioProfiles.stone
}

export const blockSound = (id: number) => blockAudio(id).material

export interface GroundContact { cell: Vec3; id: number }

const footOffsets = [0, -.27, .27] as const

/** Look up the actual contact at a block edge, on a slab or on a step. */
export function groundContact([x, y, z]: Vec3, read: BlockReader): GroundContact | undefined {
  const feet: Vec3 = [x, y - .035, z]
  const level = Math.floor(feet[1])
  for (const dx of footOffsets) for (const dz of footOffsets) {
    const cell: Vec3 = [Math.floor(x + dx), level, Math.floor(z + dz)]
    const id = read(...cell)
    if (id !== UNKNOWN && isSolid(id) && bodyIntersectsBlock(feet, cell, id, read)) return { cell, id }
  }
}
