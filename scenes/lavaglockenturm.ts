import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `vulkan:Glockenturm ${seed}~reich`, width: 768, shape: 'oval', biome: 'vulkan' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-lava-belfry')
  if (!p) throw new Error('Der Glockenturm fehlt auf dieser Insel. Wähle einen anderen Seed.')
  // The ruin mirrors with its tower; views are written for a tower on the right.
  const side = p.configuration.get('Glockenturm') === 'Links' ? -1 : 1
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
      { name: 'lavafeld', eye: point(-30, 24, 52), target: point(0, 8, 0), time: 140, weather: 'clear', effect: 'none' },
      { name: 'portal', eye: point(-9, 12, 27), target: point(2, 9, 4), time: 140, weather: 'clear', effect: 'none' },
      { name: 'nischenwand', eye: point(4, 12, 2), target: point(-1, 8, -14), time: 140, weather: 'clear', effect: 'none' },
      { name: 'glocke', eye: point(14, 20, 22), target: point(10, 19.8, 7), time: 140, weather: 'clear', effect: 'none' },
      { name: 'schlosskammer', eye: point(3.3, 2.7, -4.1), target: point(-3, 1.9, -9), time: 140, weather: 'clear', effect: 'none' },
      { name: 'stromaufwaerts', eye: point(-24, 34, -34), target: point(0, 4, -2), time: 140, weather: 'clear', effect: 'none' },
    ],
  }
})
