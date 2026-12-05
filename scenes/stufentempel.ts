import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const biomes = ['regenwald', 'ebenholzdschungel'] as const

export default defineScene(parameters => {
  const biome = biomes[parameters.integer('biom', 0, 0, biomes.length - 1)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Stufentempel ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-rain-temple')
  if (!p) throw new Error('Der Stufentempel fehlt auf dieser Insel. Wähle einen anderen Seed.')
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { truhe: true, weganschluss: true },
    build({ world }) {
      return {
        anker: [p.x, p.y, p.z].join(' / '), varianten: [...p.configuration].map(([k, v]) => `${k} ${v}`).join(' · '),
        truhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        weganschluss: p.accessPoints.length === 1,
      }
    },
    views: [
      { name: 'tempel', eye: point(-16, 20, 40), target: point(0, 12, 0), time: 140, weather: 'clear', effect: 'none' },
      { name: 'flanke', eye: point(26, 10, 18), target: point(0, 10, -2), time: 110, weather: 'clear', effect: 'none' },
      { name: 'kamm', eye: point(8, 21, 10), target: point(0, 23, -3), time: 150, weather: 'clear', effect: 'none' },
      { name: 'kammer', eye: point(0, 17.6, 2.5), target: point(0, 17, -5), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
