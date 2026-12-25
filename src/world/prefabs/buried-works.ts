import type { IslandCaves } from '../caves/island-caves'
import type { Vec3 } from '../grid'
import type { Terrain } from '../terrain'
import { planBuriedTemples } from './buried-temple/placement'
import type { IslandPrefab } from './island/island-prefab'
import { planSecretPassages, type SecretPassage } from './secret-passages/placement'
import { planBuriedCity } from './undercity/placement'
import type { PrefabVolumeIndex } from './volume-index'

const CITY_ENTRANCE = 18

/**
 * Everything built below an island after its caves. Planning it also digs the links from its rooms into the caves,
 * so it has to exist before the first chunk is carved.
 */
export class BuriedWorks {
  readonly city?: PrefabVolumeIndex
  readonly passages: readonly SecretPassage[]
  /** All works in the order they are dug. */
  readonly all: readonly PrefabVolumeIndex[]

  constructor(terrain: Terrain, seed: number, caves?: IslandCaves) {
    this.city = planBuriedCity(terrain, seed)
    const city = this.city?.prefab
    const tap = (from: Vec3, width?: number) => caves?.tap(from, width) ?? false
    const temples = caves ? planBuriedTemples(terrain, seed, caves.caverns(), box => city !== undefined && overlaps(city, box), tap) : []
    const reserved = (x: number, z: number, level: number) =>
      (city !== undefined && Math.abs(x - city.x) <= CITY_ENTRANCE && Math.abs(z - city.z) <= CITY_ENTRANCE) ||
      temples.some(({ prefab }) => overlaps(prefab, { minX: x, maxX: x, minZ: z, maxZ: z, minY: level - 2, topY: level + 7 }))
    this.passages = caves ? planSecretPassages(terrain, seed, reserved, tap) : []
    this.all = [...this.city ? [this.city] : [], ...temples, ...this.passages.map(({ works }) => works)]
  }

  get prefabs() { return this.all.map(({ prefab }) => prefab) }

  at(position: Vec3) { return this.all.find(({ prefab }) => prefab.contains(position))?.prefab }

  near(x: number, z: number, reach: number) {
    return this.prefabs.filter(({ minX, maxX, minZ, maxZ }) =>
      x + reach >= minX && x - reach <= maxX && z + reach >= minZ && z - reach <= maxZ)
  }
}

type Box = Pick<IslandPrefab, 'minX' | 'maxX' | 'minY' | 'topY' | 'minZ' | 'maxZ'>

const overlaps = (a: Box, b: Box) => a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ &&
  a.minY <= b.topY && a.topY >= b.minY
