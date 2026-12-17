import { biomes, type IslandBiome } from '../src/world/biomes'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { regionalBlockIds } from '../src/world/regional-block-ids'
import { Terrain } from '../src/world/terrain'
import { prefabView } from '../tools/scenes/prefab-view'
import { defineScene, type SceneView } from '../tools/scenes/scene'

const climates = ['temperate', ...Object.keys(biomes)] as IslandBiome[]
const habitats = ['alle', 'field', 'forest', 'mountain', 'shore', 'shallows', 'reef'] as const

export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'mediterran', climates)
  const habitat = parameters.choice('ort', 'alle', habitats)
  const design = parameters.choice('bau', 'alle', ['alle', ...islandPrefabCatalog.signaturesFor(biome).map(site => site.id)])
  const fixedSeed = parameters.integer('seed', -1, -1, 250)
  const seeds = fixedSeed < 0 ? Array.from({ length: 12 }, (_, i) => i) : [fixedSeed]
  const island = { seed: '', biome, shape: 'oval', width: 768 } as const
  const findSite = (index: number) => {
    const seed = `${biome}:Fundfahrt ${index}~reich`
    const terrain = new Terrain(seed, undefined, island.width, island.shape, biome)
    const prefab = terrain.prefabs.find(p => p.design.family === 'regional' &&
      (design === 'alle' || p.design.id === design) &&
      (habitat === 'alle' || p.design.site === habitat))
    return { seed, terrain, prefab }
  }
  let entry: ReturnType<typeof findSite> | undefined
  for (const index of seeds) {
    entry = findSite(index)
    if (entry.prefab) break
  }
  if (!entry?.prefab) throw new Error(`Kein Fundort in ${biome} für ${habitat}.`)
  const { seed, terrain, prefab: site } = entry
  const water = terrain.waterlineAt(site.x, site.z)
  const submerged = site.design.site === 'reef'
  const [eyeX, , eyeZ] = submerged
    ? site.world(-site.width / 2 - 1, 0, -site.length - 6)
    : site.world(-site.width - 7, 0, site.length + 12)
  const ground = terrain.surface(eyeX, eyeZ)
  const eyeY = submerged ? Math.min(water - .6, Math.max(site.y + 2, ground + 1.2))
    : Math.max(site.y + (site.design.site === 'forest' ? 11 : 5.5), ground + 2.2)
  const eye: Vec3 = [eyeX + .5, eyeY, eyeZ + .5]
  const target = site.world(0, submerged ? 1.6 : Math.min(5, (site.topY - site.y) * .4), 0)
  const outside: SceneView = { name: 'fundort', eye, target, time: 139, weather: 'clear', cableways: true }
  const cx = chunkOf(site.x), cz = chunkOf(site.z)
  return {
    island: { ...island, seed }, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] }, detailDistance: 5,
    views: [
      outside,
      ...(site.configuration.has('Innenraum') && site.design.id.endsWith('-refuge') ? [{
        name: 'wohnraum', eye: site.world(1.5, 2.7, site.length - .2), target: site.world(-1, 1.5, -2),
        time: 139, weather: 'clear' as const,
      }] : []),
    ],
    expected: { material: true },
    build(scene) {
      scene.advance(120)
      outside.eye = prefabView(scene.world, site, eye, target)
      return {
        fundort: site.design.name, standort: site.design.site, unterWasser: scene.world.submerged(...outside.eye),
        material: [...site.overview()].some(([cell, id]) => id === regionalBlockIds[biome] && scene.world.baseAt(...cell) === id),
        konfiguration: [...site.configuration].map(entry => entry.join(' ')).join(', '),
      }
    },
  }
})
