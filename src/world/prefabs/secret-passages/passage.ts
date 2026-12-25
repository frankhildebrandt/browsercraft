import { Block, Item } from '../../block-ids'
import type { Vec3 } from '../../grid'
import { carpetHatchId } from '../../../blocks/families/carpet-hatch'
import type { PrefabBuilder } from '../island/prefab-builder'
import { definePrefab, type PrefabDesign } from '../island/prefab-design'
import type { PassageRoute, Point } from './route'

/** Hidden room beside the tunnel, entered through the wall towards `side`. */
export interface Hideout { readonly door: Point; readonly side: number; readonly cave: boolean }

export interface PassagePlan extends PassageRoute {
  /** World height of the tunnel floor. */
  readonly level: number
  readonly hideout: Hideout
}

/** Distances from the middle of the tunnel to the hideout's back wall and to the cave behind it. */
export const HIDEOUT_REACH = 10
export const CAVE_REACH = 13
const FRAME = 7

const finds = [
  [{ id: Item.SilverIngot, count: 3 }, { id: Block.CopperLantern, count: 2 }],
  [{ id: Item.Opal, count: 2 }, { id: Block.MortuarySilk, count: 4 }],
  [{ id: Item.GoldIngot, count: 2 }, { id: Block.TurningWall, count: 1 }],
  [{ id: Block.CarpetHatch, count: 2 }, { id: Item.SilverIngot, count: 2 }],
] as const

function lining(p: PrefabBuilder, length: number) {
  p.box(-2, 0, -2, 2, 4, length + 2, Block.CutStone)
}

/** Timber the tunnel where two walls need it. The frames sit flush, so nobody gets caught on them. */
function bore(p: PrefabBuilder, length: number) {
  p.box(-1, 1, 0, 1, 3, length, Block.Air)
  p.box(0, 0, 0, 0, 0, length, Block.MossCobble)
  for (let z = FRAME; z < length - 2; z += FRAME) {
    p.box(-2, 4, z, 2, 4, z, p.palette.beam)
    for (const x of [-2, 2]) p.box(x, 1, z, x, 3, z, p.palette.beam)
    if (z % (2 * FRAME) === FRAME) p.cell(0, 3, z, p.palette.light)
  }
}

/** Climb from the tunnel to a hatch `height` blocks above its floor. */
function shaft(p: PrefabBuilder, height: number) {
  p.box(-1, 4, -1, 1, height - 1, 1, Block.CutStone)
  p.box(0, 1, 0, 0, height - 1, 0, Block.OakLadder + p.rotation % 4)
  p.cell(0, height, 0, carpetHatchId(p.rotation))
}

/** A store behind a wall that turns, sometimes with a second way out into the caves. */
function hideout(p: PrefabBuilder, { cave, loot }: { cave: boolean; loot: typeof finds[number] }) {
  p.box(-4, 0, 2, 4, 5, HIDEOUT_REACH, Block.CutStone)
  p.box(-3, 1, 3, 3, 4, HIDEOUT_REACH - 1, Block.Air)
  p.box(-3, 0, 3, 3, 0, HIDEOUT_REACH - 1, p.palette.wood)
  for (const z of [3, HIDEOUT_REACH - 1]) p.box(-3, 5, z, 3, 5, z, p.palette.beam)
  for (const y of [1, 2]) p.cell(0, y, 2, Block.TurningWall + p.rotation % 4 + (y === 2 ? 8 : 0))
  p.box(-1, 1, 5, 1, 1, 7, Block.RedCarpet)
  p.cell(0, 4, 6, p.palette.light)
  p.treasure(-3, 1, 6, loot)
  p.box(3, 1, 4, 3, 1, 6, Block.FreightCrate)
  p.cell(3, 2, 5, Block.CeramicJug)
  p.cell(3, 1, 8, Block.RopeCoil)
  p.box(-3, 1, 9, -2, 3, 9, Block.Bookcase)
  if (cave) p.box(0, 1, HIDEOUT_REACH, 0, 2, CAVE_REACH, Block.Air)
}

/** Draw one planned route. All parts work in a frame around the first shaft, at the height of the tunnel floor. */
export function secretPassage({ legs, shafts, level, hideout: room }: PassagePlan): PrefabDesign {
  const [ox, , oz] = shafts[0].at
  const local = ([x, z]: Point): Vec3 => [x - ox, 0, z - oz]
  return definePrefab({
    id: 'secret-passage', name: 'Geheimgang', family: 'secret-passage', site: 'field', underground: true, trimOffset: 0,
    lore: { stories: [
      'Wenn der Zoll ins Dorf kam, saß die ganze Straße beim Tee. Die Ware war dann schon unter den Teppichen verschwunden und zwei Häuser weiter.',
      'Eine Mauer klang hohl. Die Enkelin des Maurers drückte dagegen, und sie drehte sich so leise, als hätte jemand gestern noch die Angeln geölt.',
      'Der Gang war für schlechte Zeiten gedacht. In den guten versteckten sich die Kinder darin, bis es Abendessen gab.',
    ] },
    profile: { width: 5, length: 5, height: 5, groundProbeReach: 1 },
  }, p => {
    for (const leg of legs) p.place(lining, local(leg.from), leg.length, leg.side as 0)
    for (const leg of legs) p.place(bore, local(leg.from), leg.length, leg.side as 0)
    for (const { at, wall } of shafts) {
      p.place(shaft, local([at[0], at[2]]), at[1] - level, wall as 0)
    }
    p.place(hideout, local(room.door), { cave: room.cave, loot: finds[Math.floor(p.roll(7) * finds.length)] }, room.side as 0)
  })
}
