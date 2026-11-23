import type { PrefabBuilder } from '../prefab-builder'
import { roof, type RoofOptions } from './roof'

interface ShelterOptions extends RoofOptions {
  height: number
}

/** Build walls around the local floor and place a roof above them. */
export function shelter(p: PrefabBuilder, { halfWidth: w, halfLength: l, height: h, slope }: ShelterOptions) {
  const { beam, wood } = p.palette
  for (const x of [-w, w]) {
    for (const z of [-l, l]) p.post(x, h, z, beam)
    for (let z = 1 - l; z < l; z++) {
      p.cell(x, 1, z, wood)
      p.box(x, 3, z, x, h - 1, z, wood)
    }
  }
  p.box(-w + 1, 1, -l, w - 1, h - 1, -l, wood)
  p.box(-w + 1, 3, l, w - 1, h - 1, l, wood)
  p.place(roof, [0, h, 0], { halfWidth: w, halfLength: l, slope })
  p.lantern(0, h - 1, -l + 1)
}
