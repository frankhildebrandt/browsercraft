import { Block } from '../../../../block-ids'
import { definePrefab, type PrefabDesign, type PrefabSite } from '../../prefab-design'
import type { IslandPrefab } from '../../island-prefab'
import { building } from './building'
import type { BuildingOptions, BuildingPlan } from './plan'

interface LandmarkOptions extends BuildingOptions, Pick<PrefabDesign, 'residents'> {
  lore: PrefabDesign['lore']
  id: string
  name: string
  family: string
  site: PrefabSite
  size: readonly [halfWidth: number, halfDepth: number]
}

export function defineLandmark(options: LandmarkOptions, decorate?: (p: IslandPrefab, plan: BuildingPlan) => void) {
  const { id, name, family, site, residents, size: [width, length], levels, storey = 4 } = options
  return definePrefab({ lore: options.lore, id, name, family, site, landmark: true, trimOffset: 0, ...(residents && { residents }),
    profile: { width, length, height: levels * storey, groundProbeReach: Math.max(width, length) + 4 } }, p => {
    const plan = building(p, options)
    decorate?.(p, plan)
  })
}

/** Open arcade around a walkable court or entrance. */
export function portico(p: IslandPrefab, w: number, z: number, height: number, stone: number) {
  for (const x of [-w, -w + 3, w - 3, w]) {
    p.post(x, height, z, stone)
    p.cell(x, 0, z, p.palette.trim)
  }
  p.box(-w, height, z, w, height, z, stone)
  p.box(-w - 1, height + 1, z - 1, w + 1, height + 1, z + 1, p.palette.trim)
  for (const x of [-w, w]) p.lantern(x, height + 2, z)
}

/** A tower cross section reads as a landmark at a distance without increasing the lot size. */
export function roofBeacon(p: IslandPrefab, [width, y, z]: readonly [number, number, number], material: number) {
  const x = 0
  p.box(x - width, y, z - width, x + width, y, z + width, material)
  for (const dx of [-width, width]) for (const dz of [-width, width]) {
    p.box(x + dx, y + 1, z + dz, x + dx, y + 3, z + dz, material)
  }
  p.cell(x, y + 1, z, Block.GraniteColumn)
  p.lantern(x, y + 2, z)
  p.box(x - width - 1, y + 4, z - width - 1, x + width + 1, y + 4, z + width + 1, material)
  p.box(x - width, y + 5, z - width, x + width, y + 5, z + width, p.palette.trim)
}
