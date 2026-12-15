import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = 'perlenlagune'
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Zählhaus ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-windtower-counting-house')
  if (!p) throw new Error('Das Zählhaus fehlt auf dieser Insel. Wähle einen anderen Seed.')
  // The plan has a mirrored variant. The cameras follow the tower to its corner.
  const side = p.configuration.get('Windturm') === 'links hinten' ? 1 : -1
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(side * x, y, z)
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
      { name: 'ferne', eye: point(-40, 22, 44), target: point(-1, 8, 0), time: 140, weather: 'clear', effect: 'none' },
      { name: 'eingang', eye: point(-12, 8, 27), target: point(0, 6, 2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'hof', eye: point(1.4, 2.7, 4.6), target: point(-2, 3, -5), time: 150, weather: 'clear', effect: 'none' },
      { name: 'siebstube', eye: point(-5.4, 2.7, 3.6), target: point(-7.2, 2, -8), time: 150, weather: 'clear', effect: 'none' },
      { name: 'loggia', eye: point(-3.6, 2.7, -6), target: point(6, 2.2, -8.2), time: 150, weather: 'clear', effect: 'none' },
      { name: 'dach', eye: point(7, 8.2, -6), target: point(0, 7.5, 6), time: 150, weather: 'clear', effect: 'none' },
      { name: 'empfang', eye: point(5.8, 7.7, 6.2), target: point(-5, 7.4, 8), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
