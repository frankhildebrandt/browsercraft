import { blocks, isSolid } from '../../blocks/catalog'
import { DecorativeBlock } from '../../blocks/families/decorative-block'
import { DockBlock } from '../../blocks/families/dock-block'
import { GeologicalBlock } from '../../blocks/families/geological-block'
import { TerrainBlock } from '../../blocks/families/terrain-block'
import { Block } from '../../world/block-ids'
import { architectureStates } from '../../world/architecture-blocks'
import { UNKNOWN, type BlockReader, type Vec3 } from '../../world/grid'
import { isWater } from '../../world/water-level'
import { bodyIntersectsBlock } from '../player'
import type { SoundSurface } from './samples'

const mud = new Set<number>([Block.Mud, Block.Silt, Block.Peat])
const sand = new Set<number>([Block.Sand, Block.DuneSand, Block.CoralSand, Block.RedSand, Block.WhiteSand])
const metal = new Set<number>([Block.DockBrass, Block.DockCopper, Block.CopperPanel, Block.IronCasement, Block.TinPlate,
  Block.SilverRelief, Block.BrassPanel, Block.GoldFiligree, Block.OxidizedCopper, Block.CopperGrille])
const cloth = new Set<number>([Block.RedCarpet, Block.BlueCarpet, Block.MossCarpet, Block.HayBale, Block.CanvasLinen, Block.CanvasOchre])

export function blockSound(id: number): SoundSurface {
  if (isWater(id)) return 'water'
  const architecture = architectureStates.get(id)
  if (architecture) return blockSound(architecture.block.finish)
  if (id === Block.Snow || id === Block.SnowyGranite) return 'snow'
  if (id === Block.Ice) return 'ice'
  if (metal.has(id)) return 'metal'
  if (mud.has(id)) return 'mud'
  if (sand.has(id)) return 'sand'
  if (cloth.has(id)) return 'cloth'
  const block = blocks[id]
  if (!block) return 'stone'
  if (block instanceof DockBlock) {
    if (block.finish !== undefined) return blockSound(block.finish)
    if (block.textures === 'Boards' || block.textures === 'Bark') return 'wood'
  }
  if (block.grass || block.tree === 'canopy' || block.render === 'foliage') return 'grass'
  if (block instanceof TerrainBlock && block.palette.pattern === 'ice') return 'ice'
  if (block instanceof GeologicalBlock && block.finish === 'sand') return 'sand'
  if (block.preferredTool === 'shovel') return 'gravel'
  if (block.preferredTool === 'axe' || block.burnTicks !== undefined) return 'wood'
  if (block instanceof DecorativeBlock && block.pattern === 'metal') return 'metal'
  return 'stone'
}

/** Look up the actual contact at a block edge, on a slab or on a step. */
export function groundSound([x, y, z]: Vec3, read: BlockReader): SoundSurface {
  const feet: Vec3 = [x, y - .035, z]
  const level = Math.floor(feet[1])
  for (const dx of [0, -.27, .27]) for (const dz of [0, -.27, .27]) {
    const cell: Vec3 = [Math.floor(x + dx), level, Math.floor(z + dz)]
    const id = read(...cell)
    if (id !== UNKNOWN && isSolid(id) && bodyIntersectsBlock(feet, cell, id, read)) return blockSound(id)
  }
  return 'stone'
}
