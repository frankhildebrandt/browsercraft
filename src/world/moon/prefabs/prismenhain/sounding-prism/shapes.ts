import { Block as B, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { sculpt } from '../../drawing/sculpt'
import type { Mineral } from '../minerals'

/** A tuning fork as high as a house, with a light at the tip of each prong. */
export function tuningFork(p: IslandPrefab, { body, light }: Mineral) {
  p.box(-1, 1, -1, 1, 1, 1, B.PolishedObsidian)
  p.box(0, 2, 0, 0, 4, 0, B.IronCasement)
  p.box(-2, 5, 0, 2, 5, 0, B.IronCasement)
  p.box(-3, 6, 0, 3, 6, 0, B.IronCasement)
  p.box(-1, 6, 0, 1, 6, 0, body)
  for (const side of [-1, 1]) {
    const height = 15 + Math.round(p.roll(20 + side) * 2)
    p.box(side * 3, 6, 0, side * 3, height, 0, B.IronCasement)
    p.box(side * 4, 7, 0, side * 4, height - 2, 0, B.SilverRelief)
    for (const z of [-1, 1]) p.box(side * 3, 8, z, side * 3, height - 4, z, body)
    p.cell(side * 3, height + 1, 0, light)
  }
  p.cell(0, 7, 0, light)
}

/** Height of the ring that carries the chains and of the plate they hold. */
const RING = 16, PLATE = 11

/** Distance of the legs from the axis; they move in by one every five rows. */
const legReach = (y: number) => 5 - Math.floor(y / 5)

/** Four legs that lean together under a ring, with a light at the foot of each. */
function trestle(p: IslandPrefab, light: number) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = 0; y <= RING; y++) {
    const reach = legReach(y), below = legReach(Math.max(0, y - 1))
    p.box(sx * below, y, sz * below, sx * reach, y, sz * reach, y === 1 ? light : B.PolishedObsidian)
  }
  for (const side of [-2, 2]) {
    p.box(-2, RING, side, 2, RING, side, B.IronCasement)
    p.box(side, RING, -2, side, RING, 2, B.IronCasement)
    for (const z of [-2, 2]) p.box(side, PLATE + 1, z, side, RING - 1, z, B.AnchorChain)
  }
}

/** An obelisk broken along a slant: one half stands, the other hangs above it in chains and never quite comes to rest. */
export function splitObelisk(p: IslandPrefab, { body, facet, light }: Mineral) {
  p.box(-2, 1, -2, 2, 1, 2, B.IronCasement)
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
    const crack = 5 + x, rim = Math.abs(x) + Math.abs(z)
    const side = rim === 1 ? facet : body
    p.box(x, 2, z, x, crack, z, side)
    p.box(x, crack + 4, z, x, rim === 2 ? 13 : 17, z, side)
  }
  p.box(0, 6, 0, 0, 7, 0, light)
  p.box(0, 18, 0, 0, 19, 0, light)
  p.box(-2, PLATE, -2, 2, PLATE, 2, B.IronCasement)
  trestle(p, light)
}

/** Columns through which the crack in the egg runs, from the pedestal upwards. */
const crack = [0, 1, 1, 0, 0]

/** A dark egg with a crack of light down its front. */
function egg(p: IslandPrefab, light: number) {
  sculpt(p, [-1, 2, -1], [1, 6, 1], (x, y, z) =>
    Math.hypot(x / 1.9, z / 1.9, (y - 4) / 2.9) <= 1 ? z === 1 && x === crack[y - 2] ? light : B.PolishedObsidian : undefined)
}

/** A crown of crystals that rises outwards round a cracked, glowing egg; the side towards the visitor stays open. */
export function crystalNest(p: IslandPrefab, { body, facet, light }: Mineral) {
  for (let i = -5; i <= 5; i++) {
    const angle = Math.PI + i * .42, height = 6 + Math.round(p.roll(40 + i) * 5), bend = height >> 1
    const at = (r: number) => [Math.round(Math.sin(angle) * r), Math.round(Math.cos(angle) * r)]
    const [x, z] = at(4), [ox, oz] = at(5.2)
    p.box(x, 0, z, x, bend + 1, z, body)
    p.box(ox, 0, oz, ox, height, oz, i % 2 ? body : facet)
    if (i % 2) p.cell(ox, height + 1, oz, light)
  }
  p.box(-2, 1, -2, 2, 1, 2, B.MoonIvory)
  egg(p, light)
  p.treasure(0, 1, 3, [{ id: Item.Crystal, count: 4 }, { id: Item.Opal, count: 1 }])
}
