import { blocks } from '../../../../../blocks/catalog'
import { architectureBlocks } from '../../../../architecture-blocks'
import { Block, WOOD_ID_STRIDE } from '../../../../block-ids'
import { doorKinds } from '../../../../construction'
import type { IslandPrefab } from '../../island-prefab'

export type Facade = 'Gesims' | 'Erker' | 'Loggia' | 'Arkaden' | 'Werkstatttore' | 'Glasfront'
export type Roof = 'Satteldach' | 'Walmdach' | 'Flachdach' | 'Dachgarten' | 'Sägezahn' | 'Glasdach'
export type Interior = 'Wohnräume' | 'Gasthaus' | 'Lesesaal' | 'Werkstatt' | 'Lager' | 'Markthalle' | 'Pflanzenhaus'
type Options<T> = readonly [T, ...T[]]

export interface BuildingOptions {
  levels: number
  fixedLevels?: true
  forecourtDepth?: number
  storey?: number
  facades: Options<Facade>
  roofs: Options<Roof>
  interior: Options<Interior>
  finish?: 'brick' | 'wood' | 'regional'
  trim?: number
  roofTiles?: Options<number>
}

export interface BuildingPlan {
  w: number
  l: number
  floors: number
  storey: number
  facade: Facade
  roof: Roof
  interior: Interior
  wall: number
  trim: number
  boards: number
  floor: number
  window: number
  stair: number
  approachStair: number
  sill: number
  roofTile: number
  door: typeof doorKinds[number]
  chimney: boolean
  striped: boolean
  ornament: number
}

export function buildingPlan(p: IslandPrefab, options: BuildingOptions): BuildingPlan {
  const facade = p.appearance('Fassade', options.facades)
  const roof = p.appearance('Dach', options.roofs)
  const interior = p.appearance('Innenausbau', options.interior)
  const floors = p.appearance('Geschosse', options.fixedLevels ? [options.levels] : [options.levels, options.levels + 1])
  const wall = options.finish === 'wood' ? p.palette.wood : options.finish === 'brick'
    ? p.appearance('Wandblock', [Block.FlemishBrick, Block.LimestoneAshlar, Block.HoneyClinker, Block.GraphiteClinker,
      Block.SandstoneAshlar, Block.SlateAshlar]) : p.palette.stone
  const trim = options.trim ?? (wall === Block.LimestoneAshlar ? Block.GraniteAshlar : Block.PlasterMolding)
  const floor = interior === 'Lager' || interior === 'Werkstatt' ? Block.CutStone :
    interior === 'Markthalle' || interior === 'Pflanzenhaus' ? Block.Terrazzo : Block.OakParquet
  const window = p.appearance('Fensterrahmen', [Block.IronWindow, Block.CopperWindow, Block.StoneWindow])
  const roofTile = p.appearance('Dachdeckung', options.roofTiles ?? [Block.ClayRoof, Block.SlateRoof, Block.CopperRoof])
  const storey = options.storey ?? 4
  const door = doorKinds.find(kind => kind.timber.boards === p.palette.wood) ?? doorKinds[0]
  const chimney = roof !== 'Glasdach' && interior !== 'Pflanzenhaus' && p.appearance('Kamin', ['mit Kamin', 'ohne Kamin']) === 'mit Kamin'
  const striped = p.appearance('Mauerwerk', ['Bänder', 'Einfarbig']) === 'Bänder'
  const ornament = options.finish === 'brick' ? p.appearance('Ornament', ['Stuck', 'Schlussstein', 'Bronze']) : undefined
  p.describe('Wandblock', blocks[wall].name)
  p.describe('Fensterrahmen', blocks[window].name)
  const roofing = roof === 'Flachdach' || roof === 'Dachgarten' ? trim : roofTile
  p.describe('Dachdeckung', blocks[roofing].name)
  p.describe('Geschosshöhe', storey)
  const species = Math.floor(p.palette.wood / WOOD_ID_STRIDE)
  const approachStair = architectureBlocks.find(block => block.finish === wall && block.form === 'stairs')?.id ?? Block.StoneStairs
  const sill = architectureBlocks.find(block => block.finish === wall && block.form === 'slab')?.id ?? Block.StoneHalf
  return { w: p.width, l: p.length, floors, storey, facade, roof, interior, wall, trim, floor,
    window, roofTile, door, chimney, striped, approachStair, sill,
    ornament: ornament === 'Stuck' ? Block.StuccoRosette : ornament === 'Bronze' ? Block.BronzeMedallion : Block.CarvedKeystone,
    boards: p.palette.wood, stair: Block.OakStairs + species * WOOD_ID_STRIDE }
}
