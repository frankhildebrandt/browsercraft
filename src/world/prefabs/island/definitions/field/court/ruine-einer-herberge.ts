import { Block, Item } from '../../../../../block-ids'
import type { Vec3 } from '../../../../../grid'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { refugeHearth } from '../../../parts/mountain-refuge'
import { approach } from '../../../parts/regional/fittings'
import { roadsideRoofs, roadsideWing, type RoadsideWear } from '../../../parts/roadside-wing'

const layouts = ['Längshaus', 'Winkelhof', 'Zwei Flügel'] as const
const reflectedTurns = [0, 3, 2, 1] as const
type RoomUse = 'Stube' | 'Kammer' | 'Vorrat'
type Room = readonly [use: RoomUse, x: number, z: number, turn: 0 | 1 | 3, width: number]

export default definePrefab({
  lore: { stories: [
    'Im Schutt fanden wir einen Türklopfer und einen Topflöffel. Der Wirt hatte in der letzten Nacht beide aneinander geschlagen, bis alle wach und draußen waren.',
  ] },
  id: 'court-5', name: 'Ruine einer Herberge', family: 'court', residents: ['villager'], site: 'field',
  profile: { ...prefabProfiles.grand, width: 7, length: 6, groundProbeReach: 8, maxGroundRelief: 5, requiresAccess: true },
  trimOffset: 4,
}, p => {
  const w = p.width, l = p.length
  const layout = p.appearance('Grundriss', layouts)
  const count = p.appearance('Räume', [2, 3])
  const state = p.appearance('Erhaltung', ['Alte Herberge', 'Moos in den Fugen', 'Eingebrochener Flügel'])
  const roof = p.appearance('Dachdeckung', roadsideRoofs)
  const mirrored = p.roll(43) < .5
  p.foundation(w, l)
  p.box(-w - 1, 1, -l, w + 1, 7, l, Block.Air)
  p.box(-1, 0, 0, 1, 0, l, Block.GardenPaving)
  p.cell(0, 0, 0, Block.CompassMosaic)
  for (const x of [-w, w]) {
    p.box(x - 1, 1, l, x + 1, 1, l, state === 'Alte Herberge' ? p.palette.stone : Block.MossCobble)
    p.cell(x, 2, l, Block.CopperLantern)
    p.cell(x - Math.sign(x), 1, l - 2, Block.WoodenSeat)
  }
  for (const [use, x, z, turn, width] of innRooms(layout, w, l).slice(0, count)) {
    const rotation = mirrored ? reflectedTurns[turn] : turn
    const wear: RoadsideWear = state === 'Eingebrochener Flügel' && use === 'Kammer' ? 'Eingebrochen'
      : state === 'Alte Herberge' && use !== 'Kammer' ? 'Gedeckt' : 'Geflickt'
    const glass = use === 'Stube' ? Block.RootAmberGlass : undefined
    const at: Vec3 = [mirrored ? -x : x, 0, z]
    p.place(roadsideWing, at, { w: width, l: 2, roof, wear, glass, opening: use === 'Kammer' ? 0 : 1 }, rotation)
    p.place(furnishInnRoom, at, { use, w: width, bread: 1 + Math.floor(p.roll(45, x, z) * 3) }, rotation)
  }
  approach(p, l + 1)
  p.workspot('sweep', 0, 2, [0, 1], 1)
})

/** Open every room onto the yard, leaving a sheltered common room in each plan. */
function innRooms(layout: typeof layouts[number], w: number, l: number): readonly Room[] {
  const end = w - 2, rear = -l + 2
  switch (layout) {
    case 'Längshaus': return [['Stube', 3 - w, rear, 0, 3], ['Kammer', end, rear, 0, 2], ['Vorrat', end, 2, 1, 2]]
    case 'Winkelhof': return [['Stube', 0, rear, 0, 3], ['Kammer', end, 1, 1, 2], ['Vorrat', -end, 1, 3, 2]]
    case 'Zwei Flügel': return [['Stube', -end, -1, 3, 3], ['Kammer', end, -1, 1, 2], ['Vorrat', 0, rear, 0, 2]]
  }
}

/** Leave the objects that identify the rooms and provisions beside the hearth. */
function furnishInnRoom(p: PrefabBuilder, { use, w, bread }: { use: RoomUse; w: number; bread: number }) {
  switch (use) {
    case 'Stube':
      p.cell(-1, 1, -1, Block.DiningTable)
      p.cell(-1, 2, -1, Block.CeramicJug)
      p.cell(-1, 1, 0, Block.WickerStool)
      p.treasure(0, 1, -1, [{ id: Block.WindgrainLoaf, count: bread }, { id: Item.Firestarter, count: 1 }])
      refugeHearth(p, w - 1, -1)
      p.cell(0, 3, 1, Block.PaperLantern)
      break
    case 'Kammer':
      p.box(-1, 1, -1, -1, 1, 0, Block.UpholsteredBench)
      p.cell(1, 1, -1, Block.FreightCrate)
      p.cell(0, 1, 0, Block.RedCarpet)
      p.cell(0, 3, -1, Block.PaperLantern)
      break
    case 'Vorrat':
      p.cell(-1, 1, -1, Block.HayBale)
      p.cell(1, 1, -1, Block.FreightCrate)
      p.cell(1, 2, -1, Block.CeramicJug)
      break
  }
}
