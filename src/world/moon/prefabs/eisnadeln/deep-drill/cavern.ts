import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { column, eachColumn } from '../../drawing/sculpt'
import { CAVERN, LAKE, POOL, SHELF, vault } from './plan'
import { whaleAt } from './whale'

const inWater = (x: number, z: number) => Math.hypot(x, z - LAKE.z) < LAKE.radius || Math.hypot(x, z) < POOL

/** The blue hollow in the deep ice: a faceted vault, a shelf to walk on and the closed basins of the water. */
export function cavern(p: IslandPrefab, plant: number) {
  eachColumn(CAVERN.radius, (x, dz) => {
    const z = dz + CAVERN.z, top = vault(x, z)
    if (top === undefined) return
    const facet = p.roll(11, Math.floor(x / 3), Math.floor(z / 3))
    p.box(x, top + 1, z, x, top + 2, z, facet < .3 ? B.BlueSlate : facet < .75 ? B.Rimeglass : B.Ice)
    column(p, x, z, LAKE.floor - 1, top, y => {
      if (y > SHELF) return B.Air
      if (!inWater(x, z)) return y === SHELF ? B.Ice : B.BlueSlate
      return y <= LAKE.floor ? whaleAt(x, z - LAKE.z) ?? B.PolishedObsidian : B.Water
    })
  })
  icicles(p)
  waterPlants(p, plant)
}

/** The wall of the hollow, two blocks thick, so that no vein or ash bed shows through. */
export function cavernWall(p: IslandPrefab) {
  eachColumn(CAVERN.radius + 2, (x, dz) => {
    const z = dz + CAVERN.z
    if (vault(x, z) !== undefined || Math.hypot(x, dz) > CAVERN.radius + 1.5) return
    column(p, x, z, SHELF, SHELF + 9, y => p.roll(12 + Math.floor(y / 3), Math.round(Math.atan2(x, dz) * 5)) < .4 ? B.BlueSlate : B.Rimeglass)
  })
}

/** Hanging ice under the vault, longest over the water and nowhere at head height, some of it lit from inside. */
function icicles(p: IslandPrefab) {
  eachColumn(CAVERN.radius, (x, dz) => {
    const z = dz + CAVERN.z, top = vault(x, z), chance = p.roll(13, x, z)
    if (top === undefined || top < SHELF + 8 || chance > .09 || Math.max(Math.abs(x), Math.abs(z)) < 7) return
    const length = Math.min(2 + Math.round(chance * 55), top - SHELF - 4)
    p.box(x, top - length, z, x, top, z, B.Ice)
    if (length > 4) p.cell(x, top - length, z, B.FrostBeacon)
  })
}

/** Glowing plants along the margin of the lake, on its floor and clear of the whale. */
function waterPlants(p: IslandPrefab, plant: number) {
  eachColumn(Math.floor(LAKE.radius), (x, dz) => {
    const roll = p.roll(14, x, dz)
    if (Math.hypot(x, dz) < LAKE.radius - 2 || Math.hypot(x, dz) >= LAKE.radius || roll > .5 || whaleAt(x, dz)) return
    p.cell(x, LAKE.floor + 1, dz + LAKE.z, roll < .12 ? B.RibbonKelp : plant)
  })
}

/** Two lanterns on posts beside the chest, warm enough to be seen across the lake. */
export function farShore(p: PrefabBuilder) {
  const z = CAVERN.z - CAVERN.radius + 1
  for (const x of [-2, 2]) {
    p.cell(x, SHELF + 1, z, B.HullPlate)
    p.cell(x, SHELF + 2, z, B.CopperLantern)
  }
}
