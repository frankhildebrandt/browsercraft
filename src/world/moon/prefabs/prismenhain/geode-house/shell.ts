import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { sculpt } from '../../drawing/sculpt'
import type { Mineral, MineralName } from '../minerals'
import { BATH, HOUSE, belowCut, depthIn, layers } from './plan'

export interface Lining extends Mineral { readonly band: number }

export const bands = { Aquamarin: B.BlueCeramic, Citrin: B.OchreTile, Rosenquarz: B.MageRoofTile } satisfies Record<MineralName, number>
/** What the weather has made of the outside, in patches of two blocks. */
export const crusts = {
  Granit: [B.Stone, B.Granite, B.FjordGneiss],
  Basalt: [B.Basalt, B.Cinder, B.GraphiteClinker],
  Bimsstein: [B.Pumice, B.Tuff, B.Chalk],
} as const
type Crust = typeof crusts[keyof typeof crusts]

/**
 * Draw the rings of an agate by depth: crust, chalk, a coloured band and crystals. Each crystal keeps its length and
 * tone over a whole column of two by two blocks, so that it grows upright from the ground or hangs from the vault.
 */
function agate(p: IslandPrefab, { band, body, facet, light }: Lining, crust: Crust, depth: number,
  x: number, y: number, z: number, growth: number) {
  if (depth < 0) return
  if (depth < layers.crust) return crust[Math.floor(p.roll(1 + (y >> 1), x >> 1, z >> 1) * crust.length)]
  if (depth < layers.chalk) return B.Chalk
  if (depth < layers.band) return band
  const spike = growth * Math.max(0, p.roll(20, x >> 1, z >> 1) - .35) * 6
  if (depth >= layers.crystal + spike) return B.Air
  if (spike > 2.2 && depth >= layers.crystal + spike - 1) return light
  return p.roll(50, x >> 1, z >> 1) < .5 ? facet : body
}

/** The upright half. Crystals grow long above the loft and stay short where the house stands. */
export function houseHalf(p: IslandPrefab, lining: Lining, crust: Crust) {
  const { x: mx, y: my, z: mz, radius, cut, loft } = HOUSE, r = radius + 1
  sculpt(p, [mx - r, 0, mz - r], [mx + r, my + r, cut], (x, y, z) =>
    agate(p, lining, crust, depthIn(HOUSE, x, y, z), x, y, z, Number(y > loft + 3)))
}

/** The lying half, filled with warm water; the crystals stand on its raised side. */
export function bathHalf(p: IslandPrefab, lining: Lining, crust: Crust) {
  const { x: mx, y: my, z: mz, radius, water } = BATH, r = Math.ceil(radius) + 1
  sculpt(p, [mx - r, 0, mz - r], [mx + r, my + 4, mz + r], (x, y, z) => {
    if (!belowCut(x, y)) return
    const depth = depthIn(BATH, x, y, z), raised = x > mx + 1
    const block = !raised && depth >= layers.band ? B.Air : agate(p, lining, crust, depth, x, y, z, Number(raised) * 1.6)
    return block === B.Air && y <= water ? B.Water : block
  })
}

/** A jagged crack down the back of the larger half, as if a second blow had nearly opened it there as well. */
export function fissure(p: IslandPrefab, { body, light }: Lining) {
  const { x: mx, y: my, z: mz, radius } = HOUSE
  sculpt(p, [mx - radius, 1, mz - radius - 1], [mx, my + radius, mz - 2], (x, y, z) => {
    const depth = depthIn(HOUSE, x, y, z), middle = mx - 5 - Math.abs(y % 6 - 3) * .8
    if (depth < 0 || depth >= layers.chalk || Math.abs(x - middle) > 1.6 - Math.abs(y - my) * .1) return
    return depth < layers.crust ? B.Air : Math.abs(x - middle) < .6 ? light : body
  })
}
