import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const biomes = ['mondseen'] as const

export default defineScene(parameters => {
  const biome = biomes[parameters.integer('biom', 0, 0, biomes.length - 1)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Mondbrunnen ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-moon-stepwell')
  if (!p) throw new Error('Der Mondbrunnen fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'brunnen', eye: point(-6, 22, 30), target: point(0, -4, -2), time: 150, weather: 'clear', effect: 'none' },
      { name: 'treppen', eye: point(-9.5, 2.6, 11), target: point(4, -5, 2), time: 120, weather: 'clear', effect: 'none' },
      { name: 'becken', eye: point(0.5, -5.4, 5), target: point(0, -7, -3), time: 150, weather: 'clear', effect: 'none' },
      { name: 'nacht', eye: point(8, 14, 20), target: point(0, -2, -6), time: 356, weather: 'clear', effect: 'none' },
    ],
  }
})
