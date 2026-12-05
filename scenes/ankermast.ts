import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const biomes = ['salzpfanne'] as const

export default defineScene(parameters => {
  const biome = biomes[parameters.integer('biom', 0, 0, biomes.length - 1)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Ankermast ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-airship-mast')
  if (!p) throw new Error('Der Ankermast fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'mast', eye: point(-30, 16, 32), target: point(0, 14, 10), time: 140, weather: 'clear', effect: 'none' },
      { name: 'luftschiff', eye: point(22, 10, 24), target: point(0, 17, 14), time: 115, weather: 'clear', effect: 'none' },
      { name: 'plattform', eye: point(4.5, 19.6, -4.5), target: point(0, 19.5, 10), time: 150, weather: 'clear', effect: 'none' },
      { name: 'windenhaus', eye: point(9.5, 1.7, 2.5), target: point(9, 1.5, -4), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
