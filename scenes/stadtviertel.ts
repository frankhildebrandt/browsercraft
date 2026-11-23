import { Block } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { prefabDetails } from '../src/render/prefab-details'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const index = parameters.integer('seed', 0, 0, 99)
  const island = { seed: `urban:Quartier ${index}~normal`, shape: 'square', width: 512, biome: 'urban' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const buildings = terrain.prefabs.filter(feature => feature.design.site === 'urban')
  const feature = buildings.find(prefab => prefab.design.id === 'urban-bibliothek') ?? buildings[0]
  const garden = buildings.find(prefab => prefab.design.id === 'urban-gartenhof')
  if (!feature) throw new Error('Dieser Seed hat auf dem Gelände keinen Platz für ein Stadtviertel.')
  const { x, y, z, width, length } = feature
  const camera = (dx: number, dy: number, dz: number): Vec3 => {
    const [x, y, z] = feature.world(dx, dy, dz)
    return [x + .5, y, z + .5]
  }
  const viewCenter: Vec3 = [x + .5, y + 5, z + .5]
  return {
    island, chunks: { x: [-5, 4], z: [-5, 3] }, detailDistance: 6,
    expected: { stabil: true, beschriftet: true },
    build(scene) {
      scene.advance(120)
      return {
        gebaeude: buildings.length,
        variante: prefabDetails(feature).join(' | '),
        stabil: buildings.every(prefab => [...prefab.overview()].every(([cell, block]) => scene.world.baseAt(...cell) === block)),
        beschriftet: terrain.prefabAt([x + .5, y + 1, z + .5]) === feature,
        treppe: scene.world.baseAt(...feature.world(width - 2, 1, -length + 2)) !== Block.Air,
        eingang: doorStates[scene.world.baseAt(...feature.world(0, 1, length))]?.kind.name ?? 'Offenes Portal',
        spalten: chunkOf(feature.maxX) - chunkOf(feature.minX) + 1,
      }
    },
    views: [
      { name: 'stadt', eye: [3, 82, 46], target: [0, 40, -28], time: 150, weather: 'clear' },
      { name: 'fassade', eye: camera(7, 7, length + 16), target: viewCenter, time: 150, weather: 'clear' },
      { name: 'innen', eye: camera(0, 2.6, length - 1), target: camera(-width + 2, 2, -length + 2), time: 150, weather: 'clear' },
      ...(garden ? [{ name: 'garten', eye: garden.world(-8, 2.8, 7), target: garden.world(-3, 1.7, 1),
        time: 150, weather: 'clear' as const }] : []),
    ],
  }
})
