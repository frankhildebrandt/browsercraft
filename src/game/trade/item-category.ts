import { blocks } from '../../blocks/catalog'
import type { BlockType } from '../../blocks/block-type'
import { geologicalBlocks } from '../../blocks/definitions/geology/catalog'
import { FloraBlock } from '../../blocks/families/flora-block'
import { GeologicalBlock } from '../../blocks/families/geological-block'
import { SaplingBlock } from '../../blocks/families/sapling-block'
import { itemInfo } from '../../items/catalog'
import { recipes } from '../../items/recipes'
import { Block, Item } from '../../world/block-ids'
import { foodByItem } from '../../world/foods'
import { ingots } from '../../world/metalworking'
import { kindGroup } from '../achievements/block-kinds'

/** What kind of good an item is for traders: it decides its base value and which traders buy it. */
export type TradeCategory = 'food' | 'seed' | 'plant' | 'tool' | 'light' | 'gem' | 'ore' | 'metal' | 'wood' | 'leaves' |
  'rock' | 'soil' | 'building' | 'decor' | 'curio' | 'resource'

const gems = new Set<number>([Item.Crystal, Item.Sunprism, Item.BrinePearl, Item.StormRivet,
  ...geologicalBlocks.flatMap(({ gem }) => gem ? [gem[0]] : [])])
const metals = new Set<number>(ingots.map(({ id }) => id))
/** Crafted goods that only curio dealers deal in. */
const oddities = new Set<number>([Block.Tnt])
const crafted = new Set(recipes.map(({ result }) => result.id))
/** Material catalog sections of blocks that people build walls, floors and roofs with. */
const buildingGroups = new Set(['stairs', 'slab', 'quarter', 'window', 'fence', 'roof', 'gate', 'ladder', 'bridge', 'masonry', 'stone', 'wood'])
const geologyCategories: Readonly<Record<GeologicalBlock['finish'], TradeCategory | undefined>> = {
  ore: 'ore', gem: 'gem', wood: 'wood', leaves: 'leaves', rock: 'rock', soil: 'soil', sand: 'soil', lava: undefined,
}

/** Blocks a survival player can hold: breakable ones that drop themselves. */
const obtainable = (type: BlockType) => Number.isFinite(type.hardness) && type.drop === type.id

/** Category of a natural or crafted block from its family, tree part, light and material catalog section. */
function blockCategory(type: BlockType): TradeCategory | undefined {
  if (!obtainable(type)) return
  if (type instanceof SaplingBlock) return 'seed'
  if (type instanceof GeologicalBlock) return geologyCategories[type.finish]
  if (type instanceof FloraBlock) return 'plant'
  if (type.tree === 'trunk') return 'wood'
  if (type.tree === 'canopy') return 'leaves'
  const group = kindGroup(type.id)
  if (type.light || type.render === 'torch' || group === 'light') return 'light'
  if (group === 'basic') return crafted.has(type.id) ? 'building' : type.tier > 0 ? 'rock' : 'soil'
  if (group && buildingGroups.has(group)) return 'building'
  return crafted.has(type.id) ? 'decor' : 'curio'
}

/** The trade category of item `id`, or undefined for items nobody trades such as water, lava and unknown ids. */
export function tradeCategory(id: number): TradeCategory | undefined {
  const info = itemInfo(id)
  if (!info) return
  if (foodByItem.has(id)) return 'food'
  if (info.tool) return 'tool'
  if (gems.has(id)) return 'gem'
  if (metals.has(id)) return 'metal'
  if (oddities.has(id)) return 'curio'
  const type = info.block === undefined ? undefined : blocks[info.block]
  return type ? blockCategory(type) : 'resource'
}

/** Whether item `id` is made by any recipe. */
export const isCrafted = (id: number) => crafted.has(id)
