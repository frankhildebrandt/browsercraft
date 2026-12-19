import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import type { HandStone } from '../hand'
import { limb, type Joint } from '../limb'
import { eyes } from './eyes'
import { VENT } from './vent'

/** A giant on its knees, bent over the warmth with both palms turned down. */
export function kneeling(p: PrefabBuilder, { skin }: HandStone) {
  limb(p, [[0, 1, -6.5, 3], [0, 5, -7, 2.9], [0, 8.5, -6, 3.5]], skin)
  for (const side of [-1, 1]) {
    const mirrored = (joints: readonly Joint[]) => joints.map(([x, y, z, radius]): Joint => [x * side, y, z, radius])
    limb(p, mirrored([[3.3, 1, -8, 1.6], [3.6, 2, -1, 1.7]]), skin)
    limb(p, mirrored([[3, 9, -6, 2.4], [5.6, 8.5, -5, 2], [6.2, 5.5, -1, 1.6], [3, 5, VENT - 1, 1.3]]), skin)
    palm(p, side, skin)
  }
  p.box(0, 6, -3, 0, 8, -3, B.Emberstone)
  bowedHead(p, skin)
  p.treasure(0, 1, -2, [{ id: Item.Garnet, count: 1 }, { id: B.Emberstone, count: 4 }, { id: Item.CinderPods, count: 3 }])
}

/** A flat hand over the fire, two fingers stretched out and the warmth glowing on its inside. */
function palm(p: PrefabBuilder, side: number, skin: number) {
  p.box(side, 5, VENT - 1, side * 4, 5, VENT + 1, skin)
  p.box(side * 2, 4, VENT - 1, side * 3, 4, VENT, B.Emberstone)
  p.cell(side, 5, VENT + 2, skin)
  p.box(side * 3, 5, VENT + 2, side * 3, 5, VENT + 3, skin)
  p.box(side * 5, 5, VENT + 1, side * 5, 5, VENT + 2, skin)
}

/** A round head bowed over the hands, with a long nose and heavy brows. */
function bowedHead(p: PrefabBuilder, skin: number) {
  limb(p, [[0, 10, -4.5, 2], [0, 12.5, -3.5, 3.4], [0, 13.5, -3.5, 3.4]], skin)
  limb(p, [[0, 13, -.5, .95], [0, 11, 0, 1.05]], skin)
  eyes(p, skin, { y: 13, z: -1, gap: 1, width: 2 })
}
