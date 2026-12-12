import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { fitHill } from '../src/world/prefabs/island/parts/bolt-lane/plan'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `kreidebruch:Riegelgasse ${seed}~reich`, width: 768, shape: 'oval', biome: 'kreidebruch' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-bolt-lane')
  if (!p) throw new Error('Die Riegelgasse fehlt auf dieser Insel. Wähle einen anderen Seed.')
  const { meadow } = fitHill(p)
  const side = p.configuration.get('Treppenseite') === 'Ost' ? 1 : -1
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(side * x, meadow + y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { truhe: true, weganschluss: true },
    build({ world }) {
      return {
        anker: [p.x, p.y, p.z].join(' / '), varianten: [...p.configuration].map(([k, v]) => `${k} ${v}`).join(' · '),
        truhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        weganschluss: p.accessPoints.length === 1,
      }
    },
    views: [
      { name: 'fern', eye: point(10, 8, -62), target: point(0, -6, 0), time: 140, weather: 'clear', effect: 'none' },
      { name: 'schauseite', eye: point(-8, 4, -26), target: point(0, -6, 0), time: 140, weather: 'clear', effect: 'none' },
      { name: 'tueren', eye: point(-1.5, -2.2, -5), target: point(-1.5, -3, 2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'waechterkammer', eye: point(-5.6, -2.4, 6.6), target: point(-8, -3, 2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'backhoehle', eye: point(-5, -7.4, -1), target: point(-3, -8.2, 3), time: 140, weather: 'clear', effect: 'none' },
      { name: 'riegelkammer', eye: point(9.4, -7.4, -.6), target: point(12.5, -8.4, 3), time: 140, weather: 'clear', effect: 'none' },
      { name: 'dachwiese', eye: point(14, 6, 9), target: point(-7, 1, 3), time: 140, weather: 'clear', effect: 'none' },
    ],
  }
})
