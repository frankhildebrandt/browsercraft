import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const biomes = ['savanne', 'kupfercanyon', 'steppe'] as const

export default defineScene(parameters => {
  const biome = biomes[parameters.integer('biom', 0, 0, biomes.length - 1)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Kuppelgehöft ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-clan-domes')
  if (!p) throw new Error('Das Kuppelgehöft fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'gehoeft', eye: point(-16, 18, 34), target: point(0, 3, 0), time: 140, weather: 'clear', effect: 'none' },
      { name: 'tor', eye: point(3, 2.6, 24), target: point(0, 3, 6), time: 120, weather: 'clear', effect: 'none' },
      { name: 'hof', eye: point(-2, 2.6, 11), target: point(1, 4, -6), time: 150, weather: 'clear', effect: 'none' },
      { name: 'kuppel', eye: point(0.5, 1.6, -5), target: point(0, 3, -10), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
