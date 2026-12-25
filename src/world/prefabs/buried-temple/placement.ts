import { architectureDirections } from '../../../blocks/geometry'
import type { CaveHub } from '../../caves/cave-hub'
import { chunkOf, type Vec3 } from '../../grid'
import { hashAt } from '../../noise'
import type { Terrain } from '../../terrain'
import { IslandPrefab } from '../island/island-prefab'
import { prefabPalette } from '../island/palette'
import { PrefabVolumeIndex } from '../volume-index'
import { buriedTemple, TEMPLE } from './temple'

const DISTANCES = [32, 38]
const COVER = 10
/** Radius of the passage to the forecourt, wide enough to see the facade from the cavern. */
const APPROACH = 5

/** Rooms that already exist underground and must stay untouched. */
export type Occupied = (box: Pick<IslandPrefab, 'minX' | 'maxX' | 'minY' | 'topY' | 'minZ' | 'maxZ'>) => boolean

/** Set one temple, or two on a rich island, into the walls of dry caverns. */
export function planBuriedTemples(terrain: Terrain, seed: number, hubs: Iterable<CaveHub>, occupied: Occupied,
  tap: (from: Vec3, width: number) => boolean): PrefabVolumeIndex[] {
  const density = terrain.discoveryDensity
  if (density !== 'normal' && density !== 'reich') return []
  const temples: PrefabVolumeIndex[] = []
  for (const hub of hubs) {
    if (hub.drowned) continue
    const temple = besideCavern(terrain, seed, hub, occupied)
    if (!temple || !tap(temple.world(...TEMPLE.mouth), APPROACH)) continue
    temples.push(new PrefabVolumeIndex(temple))
    if (temples.length === (density === 'reich' ? 2 : 1)) break
  }
  return temples
}

/** Turn the facade towards the cavern, trying all four sides of it. */
function besideCavern(terrain: Terrain, seed: number, hub: CaveHub, occupied: Occupied) {
  const [cx, , cz] = hub.center
  const first = Math.floor(hashAt(cx, 5301, cz, seed) * 4)
  for (const distance of DISTANCES) for (let i = 0; i < 4; i++) {
    const facing = (first + i) % 4
    const [dx, dz] = architectureDirections[facing]
    const temple = new IslandPrefab(buriedTemple, [cx - dx * distance, hub.floor, cz - dz * distance], seed,
      prefabPalette(terrain.biome, buriedTemple, 0), (x, z) => terrain.surface(x, z), undefined, facing)
    if (fits(terrain, hub, temple) && !occupied(temple)) return temple
  }
}

function fits(terrain: Terrain, { bounds }: CaveHub, { minX, maxX, minZ, maxZ, topY }: IslandPrefab) {
  if (minX < bounds.minX || maxX > bounds.maxX || minZ < bounds.minZ || maxZ > bounds.maxZ) return false
  for (let z = minZ; z <= maxZ; z += 4) for (let x = minX; x <= maxX; x += 4) {
    if (terrain.openGround(x, z) < topY + COVER) return false
  }
  for (let z = chunkOf(minZ); z <= chunkOf(maxZ); z++) for (let x = chunkOf(minX); x <= chunkOf(maxX); x++) {
    if (terrain.metro?.has(x, z)) return false
  }
  return true
}
