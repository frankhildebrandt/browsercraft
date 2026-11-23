import { Block, Item } from './block-ids'

export const ingots = [
  { id: Item.CopperIngot, ore: Block.CopperOre, name: 'Kupferbarren', color: '#d48b66', fuel: 1 },
  { id: Item.IronIngot, ore: Block.IronOre, name: 'Eisenbarren', color: '#b6c3cb', fuel: 1 },
  { id: Item.TinIngot, ore: Block.TinOre, name: 'Zinnbarren', color: '#b8c0b1', fuel: 1 },
  { id: Item.SilverIngot, ore: Block.SilverOre, name: 'Silberbarren', color: '#deeaf6', fuel: 1 },
  { id: Item.GoldIngot, ore: Block.GoldOre, name: 'Goldbarren', color: '#ebc456', fuel: 1 },
  { id: Item.TitaniumIngot, ore: Block.TitaniumOre, name: 'Titanbarren', color: '#9faedf', fuel: 2 },
] as const

const toolClasses = [
  { kind: 'pick', label: 'spitzhacke', bars: 3 }, { kind: 'axe', label: 'axt', bars: 3 },
  { kind: 'shovel', label: 'schaufel', bars: 1 },
] as const
const toolMetals = [
  { metal: 'Kupfer', ids: [Item.CopperPick, Item.CopperAxe, Item.CopperShovel], speed: 2.3, ingot: ingots[0] },
  { metal: 'Eisen', ids: [Item.IronPick, Item.IronAxe, Item.IronShovel], speed: 3, ingot: ingots[1] },
  { metal: 'Titan', ids: [Item.TitaniumPick, Item.TitaniumAxe, Item.TitaniumShovel], speed: 4.2, ingot: ingots[5] },
]
export const metalTools = toolMetals.flatMap(({ metal, ids, speed, ingot }) =>
  toolClasses.map(({ kind, label, bars }, index) => ({
    id: ids[index], name: metal + label, color: ingot.color, kind, ingot: ingot.id, bars, speed,
  })))
export const metalToolById = new Map<number, typeof metalTools[number]>(metalTools.map(tool => [tool.id, tool]))
