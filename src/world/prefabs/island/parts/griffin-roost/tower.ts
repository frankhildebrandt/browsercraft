import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Squared radii of the drum, its footing and corbelled crown, and the height of the roost platform. */
export const ROOST = { drum: 39, crown: 46, hollow: 3, platform: 17, turret: 5 } as const

export interface Masonry {
  readonly body: number
  readonly band: number
  readonly footing: number
}

const chebyshev = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z))
const inside = (x: number, z: number, r2: number) => x * x + z * z <= r2

/**
 * The drum of the roost: a round masonry tower on a broader footing, with plaster bands, a ring of pigeon holes
 * below the crown and four slender corner turrets. The square shaft inside is honeycombed with nest niches.
 */
export function roostDrum(p: PrefabBuilder, masonry: Masonry) {
  const { drum, crown, hollow, platform } = ROOST
  const reach = Math.ceil(Math.sqrt(crown))
  for (let x = -reach; x <= reach; x++) for (let z = -reach; z <= reach; z++) {
    if (!inside(x, z, crown)) continue
    p.post(x, 0, z, masonry.footing)
    p.cell(x, 1, z, masonry.footing)
    if (inside(x, z, drum)) {
      const surface = !inside(x, z, 30)
      for (let y = 2; y < platform; y++) {
        const band = surface && (y === 6 || y === 12)
        const hole = surface && y >= 13 && y <= 15 && ((x + z + y) % 3 + 3) % 3 === 0 && (x * x + z * z) > 32
        p.cell(x, y, z, hole ? B.Air : band ? masonry.band : masonry.body)
      }
    }
    p.box(x, platform, z, x, platform, z, masonry.footing)
  }
  // Corbel course under the crown: the drum steps out again to carry the parapet.
  for (let x = -reach; x <= reach; x++) for (let z = -reach; z <= reach; z++) {
    if (inside(x, z, crown) && !inside(x, z, drum)) p.cell(x, platform - 1, z, masonry.band)
  }
  p.box(-hollow, 1, -hollow, hollow, platform - 1, hollow, B.Air)
  p.box(-hollow, 0, -hollow, hollow, 0, hollow, masonry.footing)
  for (let y = 2; y < platform; y++) {
    for (let a = -hollow; a <= hollow; a++) {
      for (const [x, z] of [[a, -hollow - 1], [a, hollow + 1], [-hollow - 1, a], [hollow + 1, a]]) {
        if (y % 2 === 0 && (Math.abs(x + z) + y / 2) % 2 === 0) p.cell(x, y, z, B.Air)
      }
    }
  }
  doorway(p, masonry)
}

/** Four corner turrets, drawn after the crown so they rise through its parapet. */
export function roostTurrets(p: PrefabBuilder, masonry: Masonry) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) turret(p, masonry, sx * ROOST.turret, sz * ROOST.turret)
}

/** A slender turret on a cross plan riding the drum, honeycombed near its top and capped by a little tiled dome. */
function turret(p: PrefabBuilder, masonry: Masonry, cx: number, cz: number) {
  const top = ROOST.platform + 3
  for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) {
    if (chebyshev(x, z) <= ROOST.hollow || (Math.abs(x - cx) === 1 && Math.abs(z - cz) === 1)) continue
    p.post(x, 0, z, masonry.footing)
    for (let y = 1; y <= top; y++) {
      const hole = y >= top - 3 && (x !== cx || z !== cz) && (x === cx || z === cz) && y % 2 === 0
      p.cell(x, y, z, hole ? B.Air : y === 1 ? masonry.footing : y % 6 === 0 ? masonry.band : masonry.body)
    }
  }
  p.box(cx - 1, top + 1, cz - 1, cx + 1, top + 1, cz + 1, B.ClayRoofTile)
  for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) p.cell(cx + dx, top + 1, cz + dz, B.Air)
  p.cell(cx, top + 2, cz, B.TileRidge + p.rotation % 4)
}

/** A round-headed doorway on the front axis, two blocks high under a keystone. */
function doorway(p: PrefabBuilder, masonry: Masonry) {
  const from = ROOST.hollow + 1, to = Math.floor(Math.sqrt(ROOST.crown))
  p.box(0, 1, from, 0, 2, to, B.Air)
  p.box(0, 0, from, 0, 0, to, masonry.footing)
  p.cell(0, 3, to - 1, masonry.band)
  p.cell(0, 3, to, B.CarvedKeystone)
  for (const x of [-1, 1]) p.box(x, 1, to, x, 3, to, masonry.band)
}
