import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder } from '../prefab-builder'
import { masonryWall } from './masonry-wall'
import { hillsideFooting } from './hillside-footing'
import { approach } from './regional/fittings'
import { slateGable } from './slate-gable'

/** Keep the watch post and the two approach lanes independent of the building above. */
export function refugeLanding(p: IslandPrefab, w: number, l: number) {
  const { stone, wood } = p.palette
  hillsideFooting(p, w, l + 1, stone)
  p.box(-w, 0, -l, w, 0, l, wood)
  p.box(-w, 0, l + 1, w, 0, l + 1, stone)
  p.box(-w, 1, -l, w, 3, l + 1, Block.Air)
  p.cell(w - 1, 1, l + 1, Block.CopperLantern)
  p.post(-1, 0, l + 2, stone)
  p.workspot('watch', -1, l + 2, [-1, l + 5], 1)
  approach(p, l + 2)
}

/** Record the shared entrance and cache layout used by the mountain refuge scenes. */
export function describeRefuge(p: IslandPrefab, w: number, l: number) {
  p.describe('Hofbreite', 2 * w + 1)
  p.describe('Hoflänge', 2 * l + 1)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describePoint('Tür', 0, 1, l)
  p.describePoint('Stand', 0, 1, 0)
  p.describePoint('Kisten', 1, 1, 0)
}

/** Carry a roof deck on tied corner posts. The rear wall anchors a full ladder through the deck. */
export function watchDeck(p: IslandPrefab, w: number, l: number, floor: number) {
  refugeLanding(p, w, l)
  const { beam, stone } = p.palette
  for (const x of [-w, w]) {
    for (const z of [-l, l]) p.box(x, 1, z, x, 3, z, beam)
    p.box(x, 3, -l, x, 3, l, beam)
  }
  p.box(-w, 1, -l, w, 3, -l, stone)
  p.box(-w, 3, l, w, 3, l, beam)
  p.box(-w, 4, -l, w, 4, l, floor)
  p.box(-1, 1, 1 - l, -1, 4, 1 - l, Block.LarchLadder + (p.rotation + 2) % 4)
}

/** Set the refuge on a stone footing with a covered landing and three sheltered sides. */
export function refugeShell(p: IslandPrefab, { halfWidth: w, halfLength: l, tile, flatCourse, timber, repaired, cross }: {
  halfWidth: number; halfLength: number; tile: number; flatCourse: number; timber: boolean; repaired: boolean; cross?: boolean
}) {
  const { stone, wood, beam } = p.palette
  refugeLanding(p, w, l)
  const wall = timber ? wood : stone
  const courses = { height: 3, stone: wall, plinth: stone, cornice: beam }
  p.place(masonryWall, [0, 1, -l], { ...courses, halfSpan: w })
  for (const x of [-w, w]) {
    p.place(masonryWall, [x, 1, 0], { ...courses, halfSpan: l - 1 }, 1)
    for (const z of [-l, l]) p.box(x, 1, z, x, 3, z, beam)
  }
  p.box(-w, 3, l, w, 3, l, beam)
  p.place(slateGable, [0, 0, 0], {
    width: (cross ? l : w) + 1, length: (cross ? w : l) + 1,
    eaves: 4, wall: wood, underlay: wall, tile, flatCourse,
  }, cross ? 1 : 0)
  if (repaired) p.cell(-w, 2, 1, timber ? Block.Boards : Block.SlateAshlar)
}

/** Line the hearth with stone and anchor its chimney to the rear wall. */
export function refugeHearth(p: PrefabBuilder, x: number, z: number) {
  const { stone } = p.palette
  p.box(x - 1, 0, z - 1, x + 1, 0, z + 1, stone)
  p.cell(x, 1, z, Block.Campfire)
  p.box(x, 1, z - 1, x, 6, z - 1, stone)
  p.box(x, 3, z, x, 7, z, stone)
}
