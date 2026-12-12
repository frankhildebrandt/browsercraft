import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { STOREY } from '../src/world/prefabs/island/parts/corbel-tower-house/plan'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `basaltwueste:Kragsteinhaus ${seed}~reich`, width: 768, shape: 'oval', biome: 'basaltwueste' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-corbel-tower-house')
  if (!p) throw new Error('Das Kragsteinhaus fehlt auf dieser Insel. Wähle einen anderen Seed.')
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const top = Number(p.configuration.get('Turmgeschosse')) * STOREY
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
      { name: 'pass', eye: point(-24, 20, 44), target: point(1, 9, -2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'hof', eye: point(4, 11, 20), target: point(0, 5, -4), time: 140, weather: 'clear', effect: 'none' },
      { name: 'kragtreppe', eye: point(7.5, 5, 7), target: point(-4, 5.5, -5), time: 140, weather: 'clear', effect: 'none' },
      { name: 'turmkopf', eye: point(-4, top + 8, 6), target: point(7, top, -9), time: 140, weather: 'clear', effect: 'none' },
      { name: 'zollkammer', eye: point(5.2, top - 2.2, -7.2), target: point(8.6, top - 3.6, -8.6), time: 140, weather: 'clear', effect: 'none' },
      { name: 'lager', eye: point(2.8, 2.7, -7.5), target: point(-8, 2, -7.5), time: 140, weather: 'clear', effect: 'none' },
      { name: 'wohnraum', eye: point(2.6, 8.4, -7), target: point(-7, 6.6, -7.2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'backraum', eye: point(-5, 2.9, 2.6), target: point(-7.3, 1.7, -3), time: 140, weather: 'clear', effect: 'none' },
    ],
  }
})
