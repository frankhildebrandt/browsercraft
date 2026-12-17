import { biomes, type BiomeId, type IslandBiome } from '../../src/world/biomes'
import { seedHash } from '../../src/world/noise'
import { islandPrefabCatalog as catalog } from '../../src/world/prefabs/island/catalog'
import { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../../src/world/prefabs/island/palette'
import type { PrefabDesign } from '../../src/world/prefabs/island/prefab-design'

const regions = Object.keys(biomes) as BiomeId[]

function regionOf(design: PrefabDesign): IslandBiome {
  const home = regions.find(b => catalog.regionalFor(b).includes(design) || catalog.signaturesFor(b).includes(design))
  if (home) return home
  if (design.site === 'mountain') return 'alpen'
  if (design.site === 'reef' || design.site === 'shallows') return 'suedsee'
  return 'temperate'
}

/** Rotate the shoreline with the entrance and leave the sea floor below the deck. */
export function sampleSite(design: PrefabDesign, index: number) {
  const rotation = index % 4
  let height = 70
  if (design.site === 'reef') height = 17
  if (design.site === 'shallows') height = design.family === 'wreck' ? 27 : 31
  if (design.profile.faceWater === 'coast') height = 34
  function ground(x: number, z: number) {
    if (design.profile.faceWater === 'coast') return [z, -x, -z, x][rotation] < 4 ? 33 : 28
    return design.site === 'shallows' ? 16 : height - 1
  }
  const palette = prefabPalette(regionOf(design), design, index)
  const site = new IslandPrefab(design, [0, height, 0], seedHash('Sichtung ' + index), palette, ground, undefined, rotation)
  return { site, ground }
}
