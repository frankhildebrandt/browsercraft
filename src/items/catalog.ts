import { blockRegistry } from '../blocks/catalog'
import type { BlockRegistry } from '../blocks/registry'
import { equipmentAndResources } from './definitions'
import type { ItemEntry, ItemInfo } from './definitions'
import { toolTier } from './tool'

export class ItemCatalog {
  private readonly items: ItemInfo[] = []
  readonly tools: number[]

  constructor(blocks: BlockRegistry, resources: Iterable<ItemEntry>) {
    for (const id of blocks.creativeIds) {
      const { name, color } = blocks.byId[id]
      this.items[id] = { name, color, block: id }
    }
    for (const [id, item] of resources) {
      if (!Number.isInteger(id) || id < 1 || id > 0xffff) throw new RangeError(`Ungültige Gegenstands-ID ${id} für ${item.name}.`)
      if (blocks.get(id)) throw new Error(`Gegenstand ${item.name} belegt die Block-ID ${id}.`)
      if (this.items[id]) throw new Error(`Gegenstands-ID ${id} ist durch ${this.items[id].name} und ${item.name} belegt.`)
      this.items[id] = item
    }
    this.tools = this.items.flatMap((item, id) => item.tool ? [id] : [])
  }

  get(id: number): ItemInfo | undefined { return this.items[id] }
}

export const itemCatalog = new ItemCatalog(blockRegistry, equipmentAndResources())
export const toolCatalog = itemCatalog.tools
export const itemInfo = (id: number) => itemCatalog.get(id)
export const isCreativeItem = (id: number) => {
  const item = itemCatalog.get(id)
  return item?.block !== undefined || item?.tool !== undefined
}
export const pickTier = (id: number) => toolTier(itemCatalog.get(id)?.tool)
