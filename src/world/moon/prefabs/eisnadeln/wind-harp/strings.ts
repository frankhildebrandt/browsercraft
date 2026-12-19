import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { SCROLL, strings } from './plan'

/** Strings of light from the sound box to the neck, each held by a dark pin, and the lamp in the scroll. */
export function strungLight(p: PrefabBuilder, light: number) {
  for (const { x, from, to } of strings) {
    p.box(x, from, 0, x, to, 0, light)
    p.cell(x, from - 1, 0, B.HullPlate)
    p.cell(x, to + 1, 0, B.HullPlate)
  }
  p.box(SCROLL.x - 1, SCROLL.y, 0, SCROLL.x + 1, SCROLL.y, 0, B.FrostBeacon)
  p.box(SCROLL.x, SCROLL.y - 1, 0, SCROLL.x, SCROLL.y + 1, 0, B.FrostBeacon)
}
