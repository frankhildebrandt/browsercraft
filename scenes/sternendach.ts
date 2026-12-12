import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = 'suedsee'
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Sternendach ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-star-roof')
  if (!p) throw new Error('Das Sternendach fehlt auf dieser Insel. Wähle einen anderen Seed.')
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { truhe: true, weganschluss: true },
    build({ world }) {
      return {
        anker: [p.x, p.y, p.z].join(' / '), varianten: [...p.configuration].map(([k, v]) => `${k} ${v}`).join(' · '),
        truhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        weganschluss: p.accessPoints.length === 1,
      }
    },
    views: [
      { name: 'ferne', eye: point(-24, 15, 58), target: point(0, 6, -2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'peilhof', eye: point(-11, 7, 27), target: point(1, 4, 2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'flanke', eye: point(22, 4.5, 2), target: point(0, 5, -5), time: 115, weather: 'clear', effect: 'none' },
      { name: 'halle', eye: point(.8, 2.7, 6.2), target: point(0, 4.6, -5), time: 140, weather: 'clear', effect: 'none' },
      { name: 'firstboden', eye: point(2.6, 7.6, -7.8), target: point(-.5, 7.2, -12), time: 140, weather: 'clear', effect: 'none' },
    ],
  }
})
