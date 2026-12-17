import { Block, Item } from '../../../../../block-ids'
import type { Vec3 } from '../../../../../grid'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { approach } from '../../../parts/regional/fittings'
import { roadsideRoofs, roadsideWear, roadsideWing } from '../../../parts/roadside-wing'

const trades = ['Schmiede', 'Zimmerei', 'Steinhauerei'] as const
type Trade = typeof trades[number]

export default definePrefab({
  lore: { stories: [
    'Die Werkleute hinterließen ihren jüngsten Hammer hier als Pfand für den nächsten Auftrag. Nach dem Sturm brachte ein Kind ihn zurück. Es brauchte jemanden, der sein Dach wieder aufrichtete.',
    'Hier wurde einst ein Streit um einen Apfelbaum verhandelt. Am Ende teilten sich beide Nachbarn den Kuchen.',
  ] },
  id: 'court-3', name: 'Alter Werkhof', family: 'court', residents: ['villager'], site: 'field',
  profile: { ...prefabProfiles.roomy, width: 5, length: 4, groundProbeReach: 7, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 2,
}, p => {
  const w = p.width, l = p.length
  const trade = p.appearance('Gewerk', trades)
  const wear = p.appearance('Dachzustand', roadsideWear)
  const roof = p.appearance('Dachdeckung', roadsideRoofs)
  const depot = p.appearance('Materiallager', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const depth = p.appearance('Werkstatttiefe', [2, 3])
  const width = w - 2
  const building: Vec3 = [0, 0, depth - l]
  p.foundation(w, l)
  p.box(-w, 1, -l, w, 7, l, Block.Air)
  p.box(-1, 0, 2 * depth - l + 1, 1, 0, l, Block.GardenPaving)
  p.place(roadsideWing, building, { w: width, l: depth, roof, wear })
  p.place(furnishWorkshop, building, { trade, depth, stock: 3 + Math.floor(p.roll(50) * 4) })
  p.box(depot * (w - 1), 0, l - 2, depot * w, 0, l, Block.MossCobble)
  p.cell(depot * (w - 1), 1, l - 1, Block.FreightCrate)
  p.cell(depot * w, 1, l - 2, trade === 'Schmiede' ? Block.Coal : trade === 'Zimmerei' ? p.palette.beam : Block.CutStone)
  p.cell(depot * w, 1, l, Block.CopperLantern)
  p.cell(-depot * (w - 1), 1, l - 1, Block.WickerStool)
  approach(p, l + 1)
  p.workspot('sweep', 0, 2, [0, 1], 1)
})

/** Put the working station and enough stock for its first operation inside the same wing. */
function furnishWorkshop(p: PrefabBuilder, { trade, depth, stock }: { trade: Trade; depth: number; stock: number }) {
  const rear = 1 - depth
  p.cell(0, 1, rear, trade === 'Schmiede' ? Block.Furnace : Block.Bench)
  p.cell(2, 1, rear + 1, Block.WoodenSeat)
  p.cell(1, 3, depth - 1, Block.CopperLantern)
  switch (trade) {
    case 'Schmiede':
      p.box(0, 1, -depth, 0, 8, -depth, Block.FlemishBrick)
      p.box(0, 2, rear, 0, 4, rear, Block.BasaltBricks)
      p.cell(0, 9, -depth, Block.BasaltHalf)
      p.cell(-1, 1, rear, Block.IronOre)
      p.treasure(1, 1, rear, [{ id: Block.CopperOre, count: stock }, { id: Block.Coal, count: stock }])
      break
    case 'Zimmerei':
      p.box(-2, 1, rear, -1, 1, rear, p.palette.beam)
      p.cell(-2, 2, rear, p.palette.wood)
      p.treasure(1, 1, rear, [{ id: Block.Boards, count: stock + 2 }, { id: Item.Rod, count: 3 }])
      break
    case 'Steinhauerei':
      p.cell(-1, 1, rear, Block.CutStone)
      p.cell(-2, 1, rear, Block.StoneHalf)
      p.treasure(1, 1, rear, [{ id: Block.Stone, count: stock + 2 }, { id: Item.Rod, count: 3 }])
      break
  }
}
