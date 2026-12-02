import { Block, Item } from './block-ids'

export const ingots = [
  { id: Item.CopperIngot, ore: Block.CopperOre, name: 'Kupferbarren', color: '#d48b66', heat: 1 },
  { id: Item.IronIngot, ore: Block.IronOre, name: 'Eisenbarren', color: '#b6c3cb', heat: 1 },
  { id: Item.TinIngot, ore: Block.TinOre, name: 'Zinnbarren', color: '#b8c0b1', heat: 1 },
  { id: Item.SilverIngot, ore: Block.SilverOre, name: 'Silberbarren', color: '#deeaf6', heat: 1 },
  { id: Item.GoldIngot, ore: Block.GoldOre, name: 'Goldbarren', color: '#ebc456', heat: 1 },
  { id: Item.TitaniumIngot, ore: Block.TitaniumOre, name: 'Titanbarren', color: '#9faedf', heat: 2 },
] as const

const toolClasses = [
  { kind: 'pick', label: 'spitzhacke' }, { kind: 'axe', label: 'axt' },
  { kind: 'shovel', label: 'schaufel' },
] as const
const toolMetals = [
  { metal: 'Kupfer', ids: [Item.CopperPick, Item.CopperAxe, Item.CopperShovel], speed: 2.3, ingot: ingots[0] },
  { metal: 'Eisen', ids: [Item.IronPick, Item.IronAxe, Item.IronShovel], speed: 3, ingot: ingots[1] },
  { metal: 'Titan', ids: [Item.TitaniumPick, Item.TitaniumAxe, Item.TitaniumShovel], speed: 4.2, ingot: ingots[5] },
]
export const metalTools = toolMetals.flatMap(({ metal, ids, speed, ingot }) =>
  toolClasses.map(({ kind, label }, index) => ({
    id: ids[index], name: metal + label, color: ingot.color, kind, ingot: ingot.id, speed,
  })))
export const metalToolById = new Map<number, typeof metalTools[number]>(metalTools.map(tool => [tool.id, tool]))
