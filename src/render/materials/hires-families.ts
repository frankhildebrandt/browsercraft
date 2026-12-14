import type { AudioMaterial } from '../../blocks/block-audio'
import { blockRegistry } from '../../blocks/catalog'
import { decorativeBlocks } from '../../blocks/definitions/decoration/catalog'
import { doorKinds } from '../../blocks/definitions/doors/catalog'
import { geologicalBlocks } from '../../blocks/definitions/geology/catalog'
import { terrainBlocks } from '../../blocks/definitions/terrain/catalog'
import type { DecorationPattern, DecorativeBlock } from '../../blocks/families/decorative-block'
import type { TerrainBlock } from '../../blocks/families/terrain-block'
import {
  ATLAS_TILES, Tile, WoodTile, biomeTile, decorativeTile, doorTile, geologyTile, speciesRingsTile, woodTile,
} from '../../world/atlas-layout'
import { Block } from '../../world/block-ids'
import { otherWoods } from '../../world/wood-species'
import { Hires, type HiresSlot } from './hires-slots'

const bySound: Partial<Record<AudioMaterial, HiresSlot>> = {
  grass: Hires.Moss, earth: Hires.Soil, mud: Hires.Soil, gravel: Hires.Granite, sand: Hires.Sand,
  stone: Hires.Granite, snow: Hires.Snow, wood: Hires.Planks, metal: Hires.Steel, cloth: Hires.Linen,
}

function terrain(block: TerrainBlock) {
  if (!block.solid || block.light || block.litLight || block.render !== 'opaque') return 0
  const material = blockRegistry.audioById[block.id].material
  switch (block.palette.pattern) {
    case 'brick': return Hires.Brick
    case 'snow-cap': return Hires.Granite
    case 'bands': return material === 'sand' ? Hires.Sand : Hires.Slate
    case 'cactus': case 'reeds': case 'bamboo': case 'leaves': case 'coral': case 'embers': case 'ice': return 0
    default: return bySound[material] ?? 0
  }
}

const byPattern: Partial<Record<DecorationPattern, HiresSlot | 0>> = {
  chain: 0, lattice: 0, seat: 0, moldWater: 0, lantern: 0, cutGlass: 0, furnaceFire: 0, furnaceDoors: 0,
  ashPoppies: 0, books: 0, breadCrust: 0, hay: 0, fungus: 0,
  lacedHide: Hires.Leather, paintedHem: Hires.Leather, steamerTrunk: Hires.Leather,
  weave: Hires.Linen, rug: Hires.Linen, canvas: Hires.Linen, wovenSteppe: Hires.Linen,
  beatenCopper: Hires.Copper, rayCopper: Hires.Copper, stormRivets: Hires.Steel,
  mossStone: Hires.Moss, soil: Hires.Soil, brick: Hires.Slate, ashlar: Hires.Slate,
  boards: Hires.Planks, panel: Hires.Planks, parquet: Hires.Planks, barnBoards: Hires.Planks,
  deckSeams: Hires.Planks, deckSeamsAcross: Hires.Planks,
}

function decoration(block: DecorativeBlock, pattern: DecorationPattern) {
  if (block.light || block.litLight || block.category === 'light' || block.aquatic) return 0
  if (block.id === Block.CopperPanel || block.id === Block.OxidizedCopper) return Hires.Copper
  if (block.id === Block.MarbleTiles || block.id === Block.MarbleFrieze) return Hires.Marble
  if (block.id === Block.SlateMosaic) return Hires.Slate
  if (block.id === Block.GraniteAshlar) return Hires.Granite
  const family = byPattern[pattern]
  if (family !== undefined) return family
  if (!block.solid || block.category === 'shore' || block.category === 'ceramic') return 0
  if (pattern === 'polished' && block.category !== 'metal') return Hires.Marble
  return bySound[blockRegistry.audioById[block.id].material] ?? 0
}

/** Classify source tiles once. Rotated blocks and building shapes share the corresponding face tiles. */
export function hiresFamilies(): Uint8Array {
  const families = new Uint8Array(ATLAS_TILES ** 2)
  families[Tile.Meadow] = Hires.Moss
  families[Tile.Turf] = families[Tile.Earth] = families[Tile.Furrows] = Hires.Soil
  families[Tile.Stone] = families[Tile.Ore] = Hires.Granite
  families[Tile.Slabs] = families[Tile.Bedrock] = Hires.Slate
  families[Tile.Sand] = Hires.Sand
  families[Tile.Bark] = Hires.Bark
  families[Tile.Rings] = Hires.Rings
  families[Tile.Boards] = families[Tile.Bench] = families[Tile.BenchTop] = Hires.Planks
  families[Tile.ChestSide] = families[Tile.ChestTop] = Hires.Planks
  for (const wood of otherWoods) {
    for (const face of [WoodTile.Boards, WoodTile.Bench, WoodTile.BenchTop, WoodTile.Chest, WoodTile.ChestTop]) {
      families[woodTile(wood, face)] = Hires.Planks
    }
  }
  for (const door of doorKinds) {
    if (door.finish === undefined) families[doorTile(door.index, false)] = families[doorTile(door.index, true)] = Hires.Planks
  }
  for (const block of terrainBlocks) families[biomeTile(block.id)] = terrain(block)
  for (const block of geologicalBlocks) {
    const { id, finish } = block
    if (block.light || block.litLight || finish === 'leaves' || finish === 'lava') continue
    const tile = geologyTile(id)
    if (finish === 'wood') {
      families[tile] = Hires.Bark
      families[speciesRingsTile(id)] = Hires.Rings
    } else if (id === Block.Marble || id === Block.Serpentine) families[tile] = Hires.Marble
    else if (id === Block.BlueSlate) families[tile] = Hires.Slate
    else if (id === Block.Moss) families[tile] = Hires.Moss
    else families[tile] = bySound[blockRegistry.audioById[id].material] ?? 0
  }
  for (const block of decorativeBlocks) {
    families[decorativeTile(block.id)!] = decoration(block, block.pattern)
    if (block.top) families[decorativeTile(block.id, true)!] = decoration(block, block.top)
  }
  return families
}
