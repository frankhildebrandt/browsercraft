import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const example = parameters.choice('fahrt', '0', ['0', '2'])
  const island = { seed: `winterlande:Ennas Saum ${example}~normal`, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'winterlande-aurora-weavery')
  if (!p) throw new Error('Die Polarlicht-Weberei fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const loom = 2 - p.length
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] }, detailDistance: 5,
    expected: { webstuhl: true, materialtruhe: true, eingang: true },
    build({ world }) {
      return {
        webstuhl: world.baseAt(...p.world(0, 2, loom)) === Block.WeightedWarp + p.rotation % 2,
        materialtruhe: p.chests.some(chest => world.chests.hasItems(chest.at)),
        eingang: p.accessPoints.length > 0 && world.baseAt(...p.world(0, 2, p.length)) === Block.Air,
        hallenbreite: Number(p.configuration.get('Spannweite')), loseEnden: Number(p.configuration.get('Lose Enden')),
        nadel: String(p.configuration.get('Hohe Nadel')), standort: [p.x, p.y, p.z].join(', '),
      }
    },
    views: [
      example === '2'
        ? { name: 'nadeldach', eye: at(-21, 14, 23), target: at(0, 10.1, 0),
          time: 286, weatherTime: 7684, sky: 'aurora', weather: 'clear' }
        : { name: 'faerbererker', eye: at(-18, 12, 21), target: at(0, 6, 0), time: 194, weather: 'clear' },
      { name: 'webstube', eye: at(2.7, 3.1, loom + 6.7), target: at(-.45, 2.85, loom), time: 130, weather: 'clear' },
    ],
  }
})
