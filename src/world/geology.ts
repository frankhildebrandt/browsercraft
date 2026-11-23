import { Block } from './block-ids'
import { MIN_Y } from './grid'
import { hashAt } from './noise'

export interface Geology {
  seed: number
  minerals?: readonly [number, number]
}

export interface ColumnGeology extends Geology {
  x: number
  z: number
}

const NEAR_SURFACE: readonly number[] = [Block.IronOre, Block.CopperOre, Block.TinOre, Block.Coal, Block.Quartz, Block.Sulfur]
const EXTRA_SHALLOW: readonly number[] = [Block.BrownCoal, Block.Flint, Block.Coal, Block.BrownCoal, Block.Flint]
const MID_DEPTH: readonly number[] = [Block.IronOre, Block.CopperOre, Block.SilverOre, Block.GoldOre, Block.Amethyst, Block.Jade,
  Block.RubyOre, Block.EmeraldOre, Block.GarnetOre, Block.OpalOre]
const DEEP: readonly number[] = [Block.DiamondOre, Block.TitaniumOre, Block.SapphireOre, Block.GoldOre, Block.RubyOre, Block.GarnetOre,
  Block.SilverOre, Block.Amethyst, Block.EmeraldOre, Block.OpalOre, Block.Jade, Block.Quartz]
const VEIN_SIZE = 6

/** World-space pockets stay continuous at chunk seams and require no allocated underground sections. */
export function veinBlock(x: number, y: number, z: number, stone: number, { seed, minerals }: Geology) {
  if (y <= MIN_Y) return stone
  const gx = Math.floor(x / VEIN_SIZE), gy = Math.floor(y / VEIN_SIZE), gz = Math.floor(z / VEIN_SIZE)
  const roll = hashAt(gx, gy, gz, seed + 603)
  const ordinaryChance = y >= 0 ? .32 : .49
  const extraShallow = y >= -35 && roll > ordinaryChance && roll <= ordinaryChance + .2
  if (roll > ordinaryChance && !extraShallow) return stone
  const dx = x - gx * VEIN_SIZE - (1.5 + 3 * hashAt(gx, gy, gz, seed + 788))
  const dy = y - gy * VEIN_SIZE - (1.8 + 2.4 * hashAt(gx, gy, gz, seed + 403))
  const dz = z - gz * VEIN_SIZE - (1.5 + 3 * hashAt(gx, gy, gz, seed + 844))
  if (dx ** 2 + dy ** 2 * 1.5 + dz ** 2 > 2.3 + roll * 5) return stone
  const layer = extraShallow ? EXTRA_SHALLOW : y < -118 ? DEEP : y < -35 ? MID_DEPTH : NEAR_SURFACE
  const regional = minerals?.[roll < .055 ? 0 : 1]
  if (regional && roll < .11 && layer.includes(regional)) return regional
  return layer[Math.floor(hashAt(gx, gy, gz, seed + 226) * layer.length)]
}

/** Put the first furnace fuel within a few blocks of the starting clearing. */
export function starterFuel(x: number, z: number, depth: number) {
  return depth >= 2 && depth <= 3 && x >= -6 && x <= -4 && z >= 3 && z <= 5
}
