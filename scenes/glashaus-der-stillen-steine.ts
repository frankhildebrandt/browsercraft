import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const biome = 'kristallhochland'
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Glashaus ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-glass-bud')
  if (!p) throw new Error('Das Glashaus fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'fernsicht', eye: point(-34, 14, -44), target: point(0, 6, -3), time: 140, weather: 'clear', effect: 'none' },
      { name: 'front', eye: point(9, 9, 18), target: point(-0.5, 8, -2), time: 130, weather: 'clear', effect: 'none' },
      { name: 'nacht', eye: point(-12, 15, 10), target: point(0, 10.5, -2), time: 356, weather: 'clear', effect: 'none' },
      { name: 'kuppelsaal', eye: point(0.2, 6.6, -8.4), target: point(0, 11, 1), time: 130, weather: 'clear', effect: 'none' },
      { name: 'kaskade', eye: point(0.2, 2.8, 3.8), target: point(0, 2.4, -6), time: 130, weather: 'clear', effect: 'none' },
    ],
  }
})
