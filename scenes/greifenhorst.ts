import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const biomes = ['klippen', 'koenigsgipfel', 'tafelkrone'] as const

export default defineScene(parameters => {
  const biome = biomes[parameters.integer('biom', 0, 0, biomes.length - 1)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Greifenhorst ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-griffin-roost')
  if (!p) throw new Error('Der Greifenhorst fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'horst', eye: point(-18, 14, 26), target: point(0, 12, 0), time: 150, weather: 'clear', effect: 'none' },
      { name: 'landesteg', eye: point(9, 22, 14), target: point(-1, 18, 0), time: 120, weather: 'clear', effect: 'none' },
      { name: 'wendel', eye: point(1.5, 2.6, 2.5), target: point(-2, 11, -2), time: 150, weather: 'clear', effect: 'none' },
      { name: 'schuppen', eye: point(-10, 2.6, 6.5), target: point(-10, 1.6, -2), time: 160, weather: 'clear', effect: 'none' },
    ],
  }
})
