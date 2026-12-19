import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { BULB, LANDING, RING, STAIR_FOOT, stairHeight } from './plan'

/** Three low terraces that carry the ring, each with a silver lip. */
export function dais(p: PrefabBuilder) {
  for (const [tier, [w, d]] of [[17, 5], [14, 3], [11, 2]].entries()) {
    const inside = (x: number, z: number) => (Math.abs(x) / (w + .5)) ** 4 + (Math.abs(z) / (d + .5)) ** 4 <= 1
    for (let x = -w; x <= w; x++) for (let z = -d; z <= d; z++) {
      if (!inside(x, z)) continue
      const lip = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !inside(x + dx, z + dz))
      p.box(x, 0, RING.z + z, x, tier + 1, RING.z + z, lip ? B.IronCasement : B.CryptMasonry)
    }
  }
}

/** The massive stem under the flight, which also carries the chamber behind the ring. */
export function stem(p: PrefabBuilder) {
  for (let z = STAIR_FOOT - 1; z >= LANDING - 1; z--) {
    const y = Math.min(stairHeight(z), BULB.floor)
    p.box(-2, 0, z, 2, y, z, B.SlateAshlar)
    if (z > RING.z) for (const x of [-2, 2]) p.cell(x, y + 1, z, z % 3 ? B.PolishedObsidian : B.LitLeyRune)
    else nerve(p, y, z)
  }
}

/** Slanting strands of light on both flanks of the stalk, with silver ribs between them. */
function nerve(p: PrefabBuilder, top: number, z: number) {
  for (const x of [-2, 2]) for (let y = 1; y < top; y++) {
    const strand = (y - z) % 6
    if (strand < 2) p.cell(x, y, z, strand ? B.LitLeyRune : B.SilverRelief)
  }
}

/** Cut the passage over the lower rim and through the shell, then lay its treads. */
export function flight(p: PrefabBuilder) {
  const tread = turned(p, B.CryptStairs, Side.back)
  for (let z = STAIR_FOOT - 1; z > LANDING; z--) {
    const y = stairHeight(z)
    p.box(-1, y, z, 1, y, z, tread)
    p.box(-1, y + 1, z, 1, y + 3, z, B.Air)
  }
}
