import { hashAt } from '../../noise'
import { urbanHousingLots, urbanSquareLots, type UrbanDistrict, type UrbanLot } from '../../urban-layout'
import type { IslandPrefab } from './island-prefab'
import type { PrefabDesign } from './prefab-design'

type PlaceTownLot = (design: PrefabDesign, lot: UrbanLot, placed: readonly IslandPrefab[]) => IslandPrefab | undefined

/** Give the town two residential lots first and reserve space for civic or industrial buildings. */
export function planTown(pool: readonly PrefabDesign[], seed: number, district: UrbanDistrict, place: PlaceTownLot) {
  const houses = pool.filter(design => design.family === 'town-housing')
  const squares = pool.filter(design => design.family === 'town-space')
  const buildings = pool.filter(design => design.family !== 'town-space')
  const placed: IslandPrefab[] = []
  const used = new Set<string>()
  const limit = district.capacity + Math.floor(hashAt(district.x, 2101, district.z, seed) * 4)
  const add = ([localX, localZ, facing]: UrbanLot, designs: readonly PrefabDesign[]) => {
    if (placed.length >= limit || !designs.length) return
    const available = designs.filter(design => !used.has(design.id))
    const choices = available.length ? available : designs
    const x = district.x + localX, z = district.z + localZ
    const lot: UrbanLot = [x, z, facing]
    const first = Math.floor(hashAt(x, 2103, z, seed) * choices.length)
    for (let offset = 0; offset < choices.length; offset++) {
      const candidate = place(choices[(first + offset) % choices.length], lot, placed)
      if (!candidate) continue
      placed.push(candidate)
      used.add(candidate.design.id)
      return
    }
  }
  for (const lot of urbanHousingLots) add(lot, houses)
  if (placed.length < 2 && houses.length) {
    const compact = houses.filter(design => design.profile.width <= 4 && design.profile.length <= 5)
    for (const lot of compactLots(seed, district.x === 0 && district.z === 0 ? 105 : district.radius - 12)) {
      if (placed.length >= 2) break
      add(lot, compact)
    }
  }
  for (const lot of urbanSquareLots) add(lot, squares)
  for (const lot of district.lots()) {
    if (Math.hypot(lot[0], lot[1]) <= district.radius - 8) add(lot, buildings)
  }
  return placed
}

/** Walk a bounded set of rings when a lagoon or a narrow islet occupies a street lot. */
function* compactLots(seed: number, reach: number): Generator<UrbanLot> {
  const phase = hashAt(0, 2120, 0, seed) * 2 * Math.PI
  for (let distance = 15; distance <= reach; distance += 6) {
    for (let step = 0; step < 16; step++) {
      const angle = phase + step / 16 * 2 * Math.PI
      const x = Math.round(Math.sin(angle) * distance), z = Math.round(Math.cos(angle) * distance)
      const facing = Math.abs(x) > Math.abs(z) ? x < 0 ? 3 : 1 : z < 0 ? 0 : 2
      yield [x, z, facing]
    }
  }
}
