import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'

const START = -30
const END = -8
/** Depth in the middle of the track; it runs out at both ends, so nobody is caught under the stern. */
const DEPTH = 2.4
const BANK = 3

/** The track of the landing: a scorched trench that sweeps in from the front, widens and ends below the stern. */
export function furrow(p: IslandPrefab) {
  for (let x = START; x <= END; x++) {
    const progress = (x - START) / (END - START), middle = Math.round(9 * (1 - progress) ** 2), half = Math.round(3 + 2 * progress)
    for (let dz = -half - BANK; dz <= half + BANK; dz++) {
      const z = middle + dz, aside = Math.abs(dz), ground = p.ground(x, z), chance = p.roll(51, x, z)
      if (aside <= half) {
        const depth = Math.round(DEPTH * Math.sin(progress * Math.PI) * (1 - (aside / (half + 1)) ** 2))
        if (depth) p.box(x, ground - depth + 1, z, x, ground, z, B.Air)
        p.cell(x, ground - depth, z, chance < .15 ? B.GlassScree : chance < .5 ? B.BoilerShell : B.Basalt)
      } else {
        const bank = Math.round((1 - (aside - half - 1) / BANK) * (1 + progress) + chance * .4 - .2)
        if (bank > 0) p.box(x, ground + 1, z, x, ground + bank, z, chance < .45 ? B.Basalt : B.PaleScree)
      }
    }
  }
}

/** Rock pushed up in front of the nose and heaped under the stern, which rests on it; it fills the end of the furrow without holes. */
export function spoil(p: IslandPrefab) {
  for (const [cx, cz, reach, rise] of [[-10, -1, 5, 2.6], [20, 5, 5, 2.4]]) {
    for (let x = cx - reach; x <= cx + reach; x++) for (let z = cz - reach; z <= cz + reach; z++) {
      const share = Math.hypot(x - cx, z - cz) / reach
      if (share >= 1) continue
      const ground = p.ground(x, z), top = Math.max(0, Math.round(rise * (1 - share ** 2) + p.roll(53, x, z) * .8 - .3))
      p.box(x, ground - 1, z, x, ground + top, z, p.roll(54, x, z) < .35 ? B.Basalt : B.PaleScree)
    }
  }
}
