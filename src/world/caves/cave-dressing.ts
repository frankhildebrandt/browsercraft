import type { CaveRoof, CaveVolume } from 'slop3.js/voxel/caves'
import { Drip } from '../../blocks/families/dripstone'
import type { IslandBiome } from '../biomes'
import { Block } from '../block-ids'
import { isLava } from '../lava-level'
import { hashAt } from '../noise'
import { isWater } from '../water-level'
import type { CaveBrush } from './cave-brush'
import { caveGrowth, growsLush, isSoft } from './cave-biomes'

/** Share of columns that carry any dripstone or growth. */
const DRESSED = .14
const HANGING = .6
const STANDING = .24
const STANDING_ON_SOFT = .05
const GROWING = .045
/** The same share on the ground of a garden or a mushroom grove. */
const LUSH = .55

interface Gap { readonly x: number; readonly z: number; readonly floor: number; readonly ceiling: number }

/** Grow dripstone and glowing plants in the finished cavities. Every piece stays within its own column. */
export function dressCaves(brush: CaveBrush, volumes: readonly CaveVolume[], biome: IslandBiome, seed: number, roof: CaveRoof) {
  if (!volumes.length) return
  const lowest = Math.floor(Math.min(...volumes.map(({ center, radii }) => center[1] - radii[1]))) - 1
  const highest = Math.ceil(Math.max(...volumes.map(({ center, radii }) => center[1] + radii[1]))) + 1
  for (let z = brush.minZ; z <= brush.maxZ; z++) for (let x = brush.minX; x <= brush.maxX; x++) {
    if (hashAt(x, 8700, z, seed) > DRESSED) continue
    for (const gap of gaps(brush, x, z, lowest, Math.min(highest, roof(x, z) + 1))) dress(brush, gap, biome, seed)
  }
}

/** Find the open stretches between a solid floor or pool and a solid ceiling. */
function* gaps(brush: CaveBrush, x: number, z: number, low: number, high: number): Generator<Gap> {
  let ceiling: number | undefined
  let open = false
  for (let y = high; y >= low; y--) {
    const air = brush.read(x, y, z) === Block.Air
    if (air) open = true
    else {
      if (open && ceiling !== undefined) yield { x, z, floor: y, ceiling }
      ceiling = y
      open = false
    }
  }
}

/**
 * Dress both ends of a gap. The sections below zero are also rebuilt on their own, so a gap that crosses zero
 * is treated as two halves that know nothing of each other.
 */
function dress(brush: CaveBrush, { x, z, floor, ceiling }: Gap, biome: IslandBiome, seed: number) {
  const height = ceiling - floor - 1
  const split = floor < 0 && ceiling >= 0
  const ground = brush.read(x, floor, z)
  const firm = grows(ground), hangs = grows(brush.read(x, ceiling, z))
  const roll = (tag: number, y: number) => hashAt(x, tag + y * 7, z, seed)
  if (!split && firm && hangs && height >= 5 && height <= 9 && roll(8701, floor) < .1) return pillar(brush, x, z, floor, ceiling)
  if (hangs) hang(brush, x, z, ceiling, split ? ceiling : height, roll(8702, ceiling))
  if (firm) stand(brush, x, z, floor, split ? -floor - 1 : height, roll(8703, floor), ground, caveGrowth(biome, roll(8704, floor), ground))
}

/** Dripstone takes up to a third of the clear height. */
const stoneLength = (clear: number, share: number) => clear < 3 ? 0 : 1 + Math.floor(share * Math.min(4, clear / 3))

function hang(brush: CaveBrush, x: number, z: number, ceiling: number, clear: number, roll: number) {
  const length = roll < HANGING ? stoneLength(clear, roll / HANGING) : 0
  for (let i = 0; i < length; i++) {
    const state = i === length - 1 ? Drip.HangingTip : i === 0 ? Drip.Root : Drip.Shaft
    brush.write(x, ceiling - 1 - i, z, Block.Dripstone + state)
  }
}

function stand(brush: CaveBrush, x: number, z: number, floor: number, clear: number, roll: number, ground: number, growth: number) {
  const standing = isSoft(ground) ? STANDING_ON_SOFT : STANDING
  const length = roll < standing ? stoneLength(clear, roll / standing * .75) : 0
  for (let i = 0; i < length; i++) brush.write(x, floor + 1 + i, z, Block.Dripstone + (i === length - 1 ? Drip.Tip : Drip.Foot))
  if (roll > 1 - (growsLush(ground) ? LUSH : GROWING) && clear >= 3) brush.write(x, floor + 1, z, growth)
}

function pillar(brush: CaveBrush, x: number, z: number, floor: number, ceiling: number) {
  brush.fill([x, floor + 1, z], [x, ceiling - 1, z], Block.Dripstone + Drip.Shaft)
  brush.write(x, floor + 1, z, Block.Dripstone + Drip.Foot)
  brush.write(x, ceiling - 1, z, Block.Dripstone + Drip.Root)
}

/** Leave rails, chests, lamps and other furnishings alone. */
const bare = new Set<number>([Block.LarchLog, Block.MineTrack, Block.Base])
const grows = (block: number) => block !== Block.Air && !bare.has(block) && !isWater(block) && !isLava(block)
