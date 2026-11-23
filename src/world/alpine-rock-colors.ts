import { Block } from './block-ids'

/** Weathered rock colors for alpine terrain, in sRGB. */
export const alpineRockColors: ReadonlyMap<number, number> = new Map([
  [Block.Granite, 0x777570],
  [Block.Limestone, 0x85827b],
  [Block.BlueSlate, 0x717375],
  [Block.Shale, 0x716e69],
  [Block.Serpentine, 0x73756f],
  [Block.PaleScree, 0x807d76],
])

export const alpineSnowyRockColor = 0x8e8c86
