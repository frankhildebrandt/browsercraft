import { Block, Item } from '../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../prefab-builder'

export const marketGoods = ['Tuch', 'Keramik', 'Proviant'] as const
export const marketCanopies = ['Ausgeblichen', 'Zerrissen', 'Nur Gestell'] as const

const goods = {
  Tuch: { display: Block.CanvasOchre, extra: Block.CanvasLinen },
  Keramik: { display: Block.CeramicJug, extra: Block.GreenCeramic },
  Proviant: { display: Block.WindgrainLoaf, extra: Item.Windgrain },
}

interface Stall {
  goods: typeof marketGoods[number]
  ochre: boolean
  canopy?: typeof marketCanopies[number]
  trade?: true
  stock?: number
}

/** Build an open booth with an accessible side passage beside its counter. */
export function fieldMarketStall(p: PrefabBuilder, plan: Stall) {
  const { canopy, ochre, trade, stock } = plan
  const { display, extra } = goods[plan.goods]
  p.box(-2, 0, -1, 2, 0, 1, p.palette.wood)
  for (const side of [-2, 2]) {
    for (const z of [-1, 1]) p.box(side, 1, z, side, 2, z, Block.OakFence)
    p.box(side, 3, -1, side, 3, 1, p.palette.wood)
    p.box(side, 4, -1, side, 4, 1, p.palette.wood)
  }
  p.box(-1, 3, -1, 1, 3, -1, p.palette.wood)
  stallCanopy(p, ochre, canopy)

  p.box(-1, 1, 0, 0, 1, 0, p.palette.wood)
  p.cell(-1, 2, 0, trade ? Block.MarketScale : display)
  p.cell(-1, 1, -1, Block.FreightCrate)
  if (trade) p.lantern(-2, 4, 1)
  if (stock === undefined) return
  const loot: PrefabChest['loot'] = [
    { id: display, count: 1 },
    { id: extra, count: stock },
    ...(trade ? [{ id: Item.CopperIngot, count: stock }] : []),
  ]
  p.treasure(0, 1, -1, loot)
}

/** Leave the timber frame intact when the fabric has weathered away. */
function stallCanopy(p: PrefabBuilder, ochre: boolean, canopy: Stall['canopy']) {
  if (canopy === 'Nur Gestell') {
    p.box(-1, 4, 1, 1, 4, 1, p.palette.wood)
    p.box(-1, 4, -1, 1, 4, -1, p.palette.wood)
    p.box(0, 4, -1, 0, 4, 1, p.palette.beam)
    return
  }
  const fabric = ochre ? Block.CanvasOchre : Block.CanvasLinen
  const slope = ochre ? Block.OchreCanvasRoof : Block.CanvasRoof
  const last = canopy === 'Zerrissen' ? 0 : 1
  p.box(-1, 4, -1, 1, 4, last, fabric)
  for (const side of [-1, 1]) {
    const roof = slope + (p.rotation + (side < 0 ? 3 : 1)) % 4
    const edge = side * 2
    p.box(edge, 4, -1, edge, 4, side < 0 ? 1 : last, roof)
  }
}
