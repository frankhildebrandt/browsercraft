import { blocks } from '../blocks/catalog'
import type { TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import type { IslandPrefab } from './prefabs/island/island-prefab'
import type { PrefabAccess } from './prefabs/island/prefab-builder'
import { trailDistance } from './trail-engineering'

export type TrailAccess = PrefabAccess & { readonly dive?: true }

const publicSites = new Set(['town-space', 'monument', 'woodland-ruin', 'court', 'summit-marker', 'lookout', 'stilt-house'])
const ruins = /ruin|abandoned|crown-fort|crown-shrine|ossuary|verschluckt|verwachsen|verfallen/i

export function overgrownApproach(prefab: IslandPrefab) {
  return ruins.test(prefab.design.family + ' ' + prefab.design.name)
}

export function destinationPriority(prefab: IslandPrefab) {
  const { site, family, landmark } = prefab.design
  if (site === 'reef' || prefab.fit || family === 'summit-cross' || prefab.configuration.has('Gipfelname')) return
  if (landmark) return family === 'regional' || family === 'town-civic' || overgrownApproach(prefab) ? 3 : 2
  if (prefab.accessPoints.length || publicSites.has(family) || overgrownApproach(prefab)) return 1
}

const solid = (id: number | undefined) => id !== undefined && blocks[id]?.solid

/** Find a walkable perimeter landing for open ruins, monuments and raised quays. */
export function perimeterAccess(prefab: IslandPrefab, root: Vec3, ground: TrailGround, water: (x: number, z: number) => number) {
  const candidates: { entry: PrefabAccess; cost: number }[] = []
  const add = (x: number, z: number, dx: number, dz: number) => {
    const nx = x + dx, nz = z + dz
    const inside = ground(x, z), outside = ground(nx, nz)
    if (!inside || !outside) return
    const floor = Math.max(inside[1], prefab.y)
    if ((!solid(prefab.writtenBlock([x, floor, z])) && floor !== inside[1]) ||
      solid(prefab.writtenBlock([x, floor + 1, z])) || solid(prefab.writtenBlock([x, floor + 2, z]))) return
    if (floor <= Math.max(water(x, z), water(nx, nz)) || floor - outside[1] > 12 || outside[1] - floor > 6) return
    const at: Vec3 = [nx, floor, nz]
    candidates.push({ entry: { at, outward: [dx, dz] }, cost: trailDistance(root, at) + Math.abs(floor - outside[1]) * 4 })
  }
  for (let x = prefab.minX; x <= prefab.maxX; x++) {
    add(x, prefab.minZ, 0, -1)
    add(x, prefab.maxZ, 0, 1)
  }
  for (let z = prefab.minZ; z <= prefab.maxZ; z++) {
    add(prefab.minX, z, -1, 0)
    add(prefab.maxX, z, 1, 0)
  }
  return candidates.sort((a, b) => a.cost - b.cost).slice(0, 4).map(({ entry }) => entry)
}

/** Give a submerged or offshore discovery a landing immediately outside its protected footprint. */
export function watersideAccess(prefab: IslandPrefab, root: Vec3, ground: TrailGround, water: (x: number, z: number) => number) {
  const entries: TrailAccess[] = []
  const diving: TrailAccess[] = []
  const wet = prefab.design.site === 'reef' || prefab.design.site === 'shallows' ||
    prefab.topY < water(prefab.x, prefab.z)
  function add(x: number, z: number, dx: number, dz: number) {
    const inside = ground(x, z)
    const neighbor = ground(x + dx, z + dz)
    if (!inside || !neighbor) return
    const outside = water(x + dx, z + dz)
    if (wet && inside[1] <= water(x, z)) {
      diving.push({ at: [x + dx, Math.max(outside + 1, neighbor[1]), z + dz], outward: [dx, dz], dive: true })
    }
    if (outside < prefab.y && solid(prefab.writtenBlock([x, prefab.y, z])) &&
      !solid(prefab.writtenBlock([x, prefab.y + 1, z])) && !solid(prefab.writtenBlock([x, prefab.y + 2, z]))) {
      entries.push({ at: [x + dx, prefab.y, z + dz], outward: [dx, dz] })
    }
  }
  for (let x = prefab.minX; x <= prefab.maxX; x++) {
    add(x, prefab.minZ, 0, -1)
    add(x, prefab.maxZ, 0, 1)
  }
  for (let z = prefab.minZ; z <= prefab.maxZ; z++) {
    add(prefab.minX, z, -1, 0)
    add(prefab.maxX, z, 1, 0)
  }
  const nearest = (points: TrailAccess[]) => points.sort((a, b) => trailDistance(root, a.at) - trailDistance(root, b.at)).slice(0, 4)
  return [...nearest(entries), ...nearest(diving)]
}

/** Bring a trail to both ends of an existing generated bridge when its deck is usable. */
export function bridgeAccess(prefab: IslandPrefab): [TrailAccess, TrailAccess] | undefined {
  if (!prefab.fit) return
  const { halfLength } = prefab.fit
  function entry(end: number): TrailAccess {
    const at = prefab.world(0, 0, end * (halfLength + 1))
    const [x, , z] = prefab.world(0, 0, end * halfLength)
    return { at, outward: [at[0] - x, at[2] - z] }
  }
  return [entry(-1), entry(1)]
}
