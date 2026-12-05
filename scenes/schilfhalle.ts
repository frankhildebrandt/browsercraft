import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const biomes = ['sumpf'] as const

export default defineScene(parameters => {
  const biome = biomes[parameters.integer('biom', 0, 0, biomes.length - 1)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Schilfhalle ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-reed-hall')
  if (!p) throw new Error('Die Schilfhalle fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'halle', eye: point(-12, 8, 24), target: point(0, 4, 2), time: 140, weather: 'clear', effect: 'none' },
      { name: 'flanke', eye: point(16, 6, -4), target: point(0, 4, 0), time: 115, weather: 'clear', effect: 'none' },
      { name: 'gaststube', eye: point(0.5, 1.7, 8.2), target: point(0, 2.5, -8), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
