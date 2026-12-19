import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { sculpt } from '../../drawing/sculpt'
import type { HandStone } from '../hand'
import { limb, type Joint } from '../limb'
import { eyes } from './eyes'
import { VENT } from './vent'

/** Middle and half axes of the skull, which is sunk to the cheekbones. */
const SKULL = { y: 4.5, z: -6, wide: 7, high: 9, deep: 6.8 } as const
/** Half axes of the room inside it. */
const ROOM = { wide: 4, high: 6.5, deep: 4 } as const
const FACE = 0

/** How far a point lies from the middle of the skull, where 1 is the surface of a ball with these half axes. */
const depth = ({ wide, high, deep }: typeof SKULL | typeof ROOM, x: number, y: number, z: number) =>
  Math.hypot(x / wide, (y - SKULL.y) / high, (z - SKULL.z) / deep)

/** A giant sunk to the cheeks looks into the fire; the tips of six fingers hold on to the ground beside it. */
export function buriedHead(p: PrefabBuilder, { skin, nail }: HandStone) {
  sculpt(p, [-7, 1, -13], [7, 14, 1], (x, y, z) =>
    depth(ROOM, x, y, z) < 1 ? B.Air : depth(SKULL, x, y, z) < 1 ? skin : undefined)
  face(p, skin)
  for (const side of [-1, 1]) for (const tip of fingertips) fingertip(p, side, tip, { skin, nail })
  chamber(p, skin)
}

/** A long nose between deep eyes, and flat ears. There was never a mouth. */
function face(p: PrefabBuilder, skin: number) {
  limb(p, [[0, 9.5, FACE, 1.1], [0, 5, FACE + 1.2, 1.4], [0, 3, FACE + 1.6, 1.9]], skin)
  for (const side of [-1, 1]) limb(p, [[side * 4, 3.5, -1.2, 1.6], [side * 2.6, 2.5, -.4, 1.6]], skin)
  eyes(p, skin, { y: 7, z: FACE, gap: 2, width: 2 })
  for (const side of [-1, 1]) limb(p, [[side * 7, 3, -6, 1.2], [side * 7.2, 8, -6.5, 1.6]], skin)
}

/** Column and row of each fingertip on one side of the fire, and how high its knuckle arches. The fingers fan out. */
const fingertips = [[5.5, VENT + 2, 3.5], [9.5, VENT + 4, 4.5], [13.5, VENT + 2, 3.5]] as const
/** Distance from the crack in the ground where a finger rises to its tip. */
const FINGER = 7

/** One finger breaks out of the ground, arches and lays its tip with the pale nail towards the visitors. */
function fingertip(p: PrefabBuilder, side: number, [x, z, height]: typeof fingertips[number], { skin, nail }: HandStone) {
  const joints: readonly Joint[] = [[side * (x - .5), -1, z - FINGER, 1.3], [side * x, height, z - FINGER + 2, 1.3], [side * x, height, z - 2.5, 1.3], [side * x, 1.2, z, 1.2]]
  limb(p, joints, skin)
  p.box(side * x - .5, 2, z - 1, side * x + .5, 2, z + 1, nail)
}

/** Someone small has lived in here for a while and came in through the neck. */
function chamber(p: PrefabBuilder, skin: number) {
  limb(p, [[-2, 4.5, -12.5, 1.2], [2, 4.5, -12.5, 1.2]], skin)
  p.box(-1, 1, -14, 1, 3, -9, B.Air)
  p.box(-3, 0, -9, 3, 0, -3, B.BasaltBricks)
  p.box(-1, 0, -13, 1, 0, -9, B.BasaltBricks)
  p.cell(1, 10, SKULL.z, B.HangingLantern)
  p.cell(-2, 1, SKULL.z, B.WoodenSeat)
  p.treasure(0, 1, SKULL.z + 3, [{ id: Item.Ruby, count: 1 }, { id: Item.RoastedPods, count: 2 }, { id: B.Obsidian, count: 4 }])
}
