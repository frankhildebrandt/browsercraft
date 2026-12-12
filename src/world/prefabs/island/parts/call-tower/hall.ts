import { Block as B } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import { cedar, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { TOWER, onSides } from './shaft'

/** Half-widths of the platform and the ring of twelve eave posts, and the front edge of the calling ground. */
export const HALL = { platform: 8, posts: 6, front: 12 } as const

const rail = woodVariant(B.OakFence, cedar)

/** The open hall at the foot of the tower: twelve eave posts round a fire with benches between the four main posts. */
export function fireHall(p: PrefabBuilder) {
  const { platform, posts } = HALL
  for (let x = -platform; x <= platform; x++) for (let z = -platform; z <= platform; z++) {
    const reach = Math.max(Math.abs(x), Math.abs(z))
    p.post(x, 0, z, B.MossCobble)
    if (reach < posts) p.cell(x, 0, z, reach <= TOWER.post ? regionalBlockIds.nebelwald : B.CedarParquet)
  }
  for (let a = -posts; a <= posts; a++) onSides(posts, a, (x, z) => {
    const entrance = z === posts && Math.abs(x) <= 1
    if (Math.abs(a) === posts || Math.abs(a) === 2) p.box(x, 1, z, x, 5, z, B.CedarLog)
    else if (!entrance) p.cell(x, 1, z, rail)
    p.cell(x, TOWER.calling, z, B.CedarLog)
  })
  p.cell(0, 0, 0, B.CutStone)
  p.cell(0, 1, 0, B.Campfire)
  for (let a = -1; a <= 1; a++) {
    p.cell(a, 1, -TOWER.post, B.WoodenSeat)
    for (const x of [-TOWER.post, TOWER.post]) p.cell(x, 1, a, B.WoodenSeat)
  }
  for (const x of [-4, 4]) for (const z of [-1, 4]) p.cell(x, 5, z, B.HangingLantern)
  for (const x of [-platform + 1, platform - 1]) for (const z of [-platform + 1, platform - 1]) p.cell(x, 5, z, B.HangingLantern)
  for (let x = -5; x <= -3; x++) p.cell(x, 1, -5, B.SplitFirewood + p.rotation % 2)
  for (const z of [5, 6]) p.cell(platform - 1, 1, z, B.CeramicJug)
  p.workspot('sweep', -4, 2, [-4, 4], 1)
  p.workspot('water', platform - 1, 4, [platform - 1, 5], 1)
}

/** The paved ground in front of the hall where the village gathers, with lamps, a chopping block and the steps down. */
export function callingGround(p: PrefabBuilder) {
  const { platform, front } = HALL
  for (let x = -4; x <= 4; x++) for (let z = platform + 1; z <= front; z++) {
    p.post(x, 0, z, B.MossCobble)
    p.cell(x, 0, z, B.GardenPaving)
  }
  for (const x of [-4, 4]) {
    p.box(x, 1, front, x, 2, front, B.CedarLog)
    p.cell(x, 3, front, B.PaperLantern)
  }
  p.cell(-3, 1, platform + 2, B.CedarLog)
  p.cell(-4, 1, platform + 1, B.SplitFirewood + p.rotation % 2)
  p.cell(-4, 1, platform + 2, B.SplitFirewood + p.rotation % 2)
  p.workspot('chop', -2, platform + 2, [-3, platform + 2], 1)
  stoneApproach(p, front + 1, { footing: B.MossCobble })
}
