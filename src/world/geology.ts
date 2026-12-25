import { Block } from './block-ids'
import { MIN_Y, SIZE } from './grid'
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
const minerals = new Set<number>([Block.Ore, ...NEAR_SURFACE, ...EXTRA_SHALLOW, ...MID_DEPTH, ...DEEP])
/** Whether a block is worth mining and must stay in place when caves change the rock around it. */
export const isMineral = (block: number) => minerals.has(block)

const VEIN_SIZE = 6
const offsetX = (gx: number, gy: number, gz: number, seed: number) => 1.5 + 3 * hashAt(gx, gy, gz, seed + 788)
const offsetY = (gx: number, gy: number, gz: number, seed: number) => 1.8 + 2.4 * hashAt(gx, gy, gz, seed + 403)
const offsetZ = (gx: number, gy: number, gz: number, seed: number) => 1.5 + 3 * hashAt(gx, gy, gz, seed + 844)

function veinLayer(y: number, roll: number) {
  const chance = y >= 0 ? .32 : .49
  if (roll > chance) return y >= -35 && roll <= chance + .2 ? EXTRA_SHALLOW : undefined
  return y < -118 ? DEEP : y < -35 ? MID_DEPTH : NEAR_SURFACE
}

function mineral(gx: number, gy: number, gz: number, roll: number, layer: readonly number[], { seed, minerals }: Geology) {
  const regional = minerals?.[roll < .055 ? 0 : 1]
  if (regional && roll < .11 && layer.includes(regional)) return regional
  return layer[Math.floor(hashAt(gx, gy, gz, seed + 226) * layer.length)]
}

/** World-space pockets stay continuous at chunk seams and require no allocated underground sections. */
export function veinBlock(x: number, y: number, z: number, stone: number, geology: Geology) {
  if (y <= MIN_Y) return stone
  const { seed } = geology
  const gx = Math.floor(x / VEIN_SIZE), gy = Math.floor(y / VEIN_SIZE), gz = Math.floor(z / VEIN_SIZE)
  const roll = hashAt(gx, gy, gz, seed + 603)
  const layer = veinLayer(y, roll)
  if (!layer) return stone
  const dx = x - gx * VEIN_SIZE - offsetX(gx, gy, gz, seed)
  const dy = y - gy * VEIN_SIZE - offsetY(gx, gy, gz, seed)
  const dz = z - gz * VEIN_SIZE - offsetZ(gx, gy, gz, seed)
  if (dx ** 2 + dy ** 2 * 1.5 + dz ** 2 > 2.3 + roll * 5) return stone
  return mineral(gx, gy, gz, roll, layer, geology)
}

/** Sample each 6³ pocket once, clipping to this column and its half-open height interval. */
export function visitVeins(geology: Geology, startX: number, startZ: number, minY: number, endY: number,
  visit: (horizontal: number, y: number, block: number) => void) {
  const { seed } = geology
  const endX = startX + SIZE, endZ = startZ + SIZE
  minY = Math.max(minY, MIN_Y + 1)
  if (endY <= minY) return
  for (let gz = Math.floor(startZ / VEIN_SIZE); gz * VEIN_SIZE < endZ; gz++) {
    const z0 = gz * VEIN_SIZE, z1 = Math.min(z0 + VEIN_SIZE, endZ)
    for (let gx = Math.floor(startX / VEIN_SIZE); gx * VEIN_SIZE < endX; gx++) {
      const x0 = gx * VEIN_SIZE, x1 = Math.min(x0 + VEIN_SIZE, endX)
      for (let gy = Math.floor(minY / VEIN_SIZE); gy * VEIN_SIZE < endY; gy++) {
        const y0 = gy * VEIN_SIZE, y1 = Math.min(y0 + VEIN_SIZE, endY)
        const roll = hashAt(gx, gy, gz, seed + 603)
        // Each pocket lies entirely above or below zero. Shallow minerals are more likely toward the top.
        if (!veinLayer(y1 - 1, roll)) continue
        const ox = offsetX(gx, gy, gz, seed), oy = offsetY(gx, gy, gz, seed), oz = offsetZ(gx, gy, gz, seed)
        const radiusSquared = 2.3 + roll * 5
        for (let y = Math.max(minY, y0); y < y1; y++) {
          const dy = (y - y0 - oy) ** 2 * 1.5
          if (dy > radiusSquared) continue
          const layer = veinLayer(y, roll)
          if (!layer) continue
          const block = mineral(gx, gy, gz, roll, layer, geology)
          for (let z = Math.max(startZ, z0); z < z1; z++) {
            const dz = (z - z0 - oz) ** 2
            if (dy + dz > radiusSquared) continue
            for (let x = Math.max(startX, x0); x < x1; x++) {
              if ((x - x0 - ox) ** 2 + dy + dz <= radiusSquared) visit(x - startX + (z - startZ) * SIZE, y, block)
            }
          }
        }
      }
    }
  }
}

/** Put the first furnace fuel within a few blocks of the starting clearing. */
export function starterFuel(x: number, z: number, depth: number) {
  return depth >= 2 && depth <= 3 && x >= -6 && x <= -4 && z >= 3 && z <= 5
}
