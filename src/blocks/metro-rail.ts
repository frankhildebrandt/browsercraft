import { Block } from '../world/block-ids'
import type { BoxParts } from './block-geometry'
import { BlockType } from './block-type'
import { transpose } from './geometry'

const parts: BoxParts = [
  [[.1, 0, .05], [.31, .065, .95]],
  [[.63, 0, .05], [.84, .065, .95]],
  [[0, .05, .17], [1, .135, .28]],
  [[0, .05, .72], [1, .135, .83]],
]

export function metroRail(id: number, northSouth: boolean) {
  return new BlockType(id, 'Gleis', '#6c7477', Infinity, {
    render: 'furniture', solid: false, occludes: false, build: false, target: false, audio: Block.TinPlate,
    parts: northSouth ? [transpose(parts[0]), ...parts.slice(1).map(transpose)] : parts,
  })
}
