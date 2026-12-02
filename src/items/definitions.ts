import { Item } from '../world/block-ids'
import { foodByItem } from '../world/foods'
import { ingots, metalTools } from '../world/metalworking'
import { otherWoods, woodenItemBases, woodVariant } from '../world/wood-species'
import { geologicalBlocks } from '../blocks/definitions/geology/catalog'
import type { Tool } from './tool'
import { expeditionResources } from './expedition-resources'

export interface ItemInfo {
  readonly name: string
  readonly color: string
  readonly block?: number
  readonly tool?: Tool
}

export type ItemEntry = readonly [id: number, info: ItemInfo]

const equipment: readonly ItemEntry[] = [
  [Item.Rod, { name: 'Eichenholzstab', color: '#d8ad72' }],
  [Item.Crystal, { name: 'Leuchtkristall', color: '#8ff8d8' }],
  [Item.WoodPick, { name: 'Holzspitzhacke', color: '#d8ad72', tool: { kind: 'pick', tier: 1 } }],
  [Item.StonePick, { name: 'Steinspitzhacke', color: '#aec2c9', tool: { kind: 'pick', tier: 2 } }],
  [Item.Shovel, { name: 'Steinschaufel', color: '#96a9ae', tool: { kind: 'shovel' } }],
  [Item.Hoe, { name: 'Gartenhacke', color: '#96a9ae', tool: { kind: 'hoe' } }],
  [Item.Axe, { name: 'Holzfälleraxt', color: '#8eacb1', tool: { kind: 'axe' } }],
  [Item.Firestarter, { name: 'Feueranzünder', color: '#d08045', tool: { kind: 'firestarter' } }],
  [Item.Glass, { name: 'Glasscheibe', color: '#bce4ee' }],
  ...metalTools.map(({ id, kind, name, color, speed }): ItemEntry => [id, {
    name, color, tool: kind === 'pick' ? { kind, speed, tier: 2 } : { kind, speed: speed + 1.2 },
  }]),
]

export function* equipmentAndResources(): Iterable<ItemEntry> {
  yield* equipment
  yield* expeditionResources
  for (const food of foodByItem.values()) yield [food.item, { name: food.name, color: food.color }]
  for (const { gem, color } of geologicalBlocks) {
    if (gem) yield [gem[0], { name: gem[1], color }]
  }
  for (const { id, name, color } of ingots) yield [id, { name, color }]
  for (const wood of otherWoods) {
    for (const [base, item] of equipment) {
      if (!woodenItemBases.includes(base)) continue
      yield [woodVariant(base, wood), {
        ...item, name: base === Item.Rod ? wood.prefix + 'holzstab' : `${item.name} (${wood.name})`,
        color: base === Item.Rod || base === Item.WoodPick ? wood.color : item.color,
      }]
    }
  }
}
