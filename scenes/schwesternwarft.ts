import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `schlamm:Schwesternwarft ${seed}~reich`, width: 768, shape: 'oval', biome: 'schlamm' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-sister-warft')
  if (!p) throw new Error('Die Schwesternwarft fehlt auf dieser Insel. Wähle einen anderen Seed.')
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const refuge = p.configuration.get('Fluchtspeicher') === 'Rechts vom Fething' ? 1 : -1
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
      { name: 'ferne', eye: point(26, 12, 54), target: point(0, 7, 0), time: 130, weather: 'clear', effect: 'none' },
      { name: 'aufgang', eye: point(refuge * 12, 13, 27), target: point(0, 5, 0), time: 130, weather: 'clear', effect: 'none' },
      { name: 'fething', eye: point(refuge * -4, 6, 10), target: point(refuge * 2.5, 6.5, -3), time: 120, weather: 'clear', effect: 'none' },
      { name: 'rueckseite', eye: point(24, 12, -26), target: point(0, 6, 0), time: 130, weather: 'clear', effect: 'none' },
      { name: 'doens', eye: point(-4.2, 5.7, -3.2), target: point(-9, 4.8, -8), time: 130, weather: 'clear', effect: 'none' },
      { name: 'kueche', eye: point(3, 5.7, -3.4), target: point(0, 5, -9), time: 130, weather: 'clear', effect: 'none' },
      { name: 'boden', eye: point(5, 9.6, -6), target: point(-9, 9, -6), time: 130, weather: 'clear', effect: 'none' },
      { name: 'fluchtkammer', eye: point(refuge * 8, 11.6, 3), target: point(refuge * 10.4, 10.2, 5.4), time: 130, weather: 'clear', effect: 'none' },
      { name: 'kate', eye: point(refuge * -7, 5.7, 5), target: point(refuge * -11, 5, 5), time: 130, weather: 'clear', effect: 'none' },
    ],
  }
})
