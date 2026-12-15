import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = 'leuchtmoor'
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Moorlichtglocke ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-marsh-gas-bell')
  if (!p) throw new Error('Die Moorlichtglocke fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'fernsicht', eye: point(-52, 17, 20), target: point(2, 8, -2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'vorplatz', eye: point(-12, 9, 20), target: point(1, 8, -2), time: 130, weather: 'clear', effect: 'none' },
      { name: 'nacht', eye: point(-15, 7.5, 5), target: point(0, 6.5, -5), time: 356, weather: 'clear', effect: 'none' },
      { name: 'glocke', eye: point(-3.8, 4.9, 0.6), target: point(0.8, 4.6, -9), time: 356, weather: 'clear', effect: 'none' },
      { name: 'laufring', eye: point(7.5, 21.8, -11), target: point(-4, 15, 4), time: 130, weather: 'clear', effect: 'none' },
      { name: 'reglerhaus', eye: point(0.5, 2.7, 11.4), target: point(0.9, 2.5, 6), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
