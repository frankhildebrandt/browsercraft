import { Block, Item, WOOD_ID_STRIDE } from './block-ids'
import { metalTools } from './metalworking'

const species = [
  [Block.Log, Block.Boards, Block.OakParquet, 'Eiche', 'Eichen', '#b98553'],
  [Block.BirchLog, Block.BirchBoards, Block.BirchParquet, 'Birke', 'Birken', '#d8c49d'],
  [Block.LarchLog, Block.LarchBoards, Block.LarchParquet, 'Lärche', 'Lärchen', '#bf8b56'],
  [Block.RedwoodLog, Block.RedwoodBoards, Block.RedwoodParquet, 'Mammutbaum', 'Mammutbaum', '#a45b47'],
  [Block.MangroveLog, Block.MangroveBoards, Block.MangroveParquet, 'Mangrove', 'Mangroven', '#976a5e'],
  [Block.AcaciaLog, Block.AcaciaBoards, Block.AcaciaParquet, 'Akazie', 'Akazien', '#cf9064'],
  [Block.CedarLog, Block.CedarBoards, Block.CedarParquet, 'Zeder', 'Zedern', '#ad7251'],
  [Block.MapleLog, Block.MapleBoards, Block.MapleParquet, 'Ahorn', 'Ahorn', '#e0b88c'],
  [Block.EbonyLog, Block.EbonyBoards, Block.EbonyParquet, 'Ebenholz', 'Ebenholz', '#685460'],
] as const

export interface Wood {
  index: number
  log: number
  parquet: number
  name: string
  prefix: string
  color: string
  boards: number
  rod: number
}

/** The first slot reuses the original oak IDs. Keep species and base IDs stable. */
export const woods: readonly Wood[] = species.map(([log, boards, parquet, name, prefix, color], index) =>
  ({ index, log, parquet, name, prefix, color, boards, rod: index * WOOD_ID_STRIDE + Item.Rod }))
export const [oak, birch, larch, redwood, mangrove, acacia, cedar, maple, ebony] = woods
export const otherWoods = woods.slice(1)
export const woodenItemBases: readonly number[] = [
  Item.Rod, Item.WoodPick, Item.StonePick, Item.Shovel, Item.Hoe, Item.Axe, Item.Firestarter, ...metalTools.map(tool => tool.id),
]

export const woodVariant = (base: number, wood: Wood) => base + wood.index * WOOD_ID_STRIDE
export const woodVariantOf = (id: number) => id >= WOOD_ID_STRIDE ? woods[Math.floor(id / WOOD_ID_STRIDE)] : undefined
export const woodBase = (id: number) => woodVariantOf(id) ? id % WOOD_ID_STRIDE : id
export const woodByBoards = new Map(woods.map(wood => [wood.boards, wood]))

export function woodIngredient(id: number, wood: Wood) {
  if (id === Block.Log) return wood.log
  if (id === Block.Boards) return wood.boards
  if (id === Item.Rod) return wood.rod
  if (id === Block.Glow) return woodVariant(id, wood)
  return id
}
