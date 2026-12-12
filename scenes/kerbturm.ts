import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `zedernhochland:Kerbturm ${seed}~reich`, width: 768, shape: 'oval', biome: 'zedernhochland' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-notch-tower')
  if (!p) throw new Error('Der Kerbturm fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'fernblick', eye: point(-42, 22, -42), target: point(0, 12, 0), time: 90, weather: 'clear', effect: 'none' },
      { name: 'vorhof', eye: point(15, 8, 21), target: point(3, 9, 0), time: 130, weather: 'clear', effect: 'none' },
      { name: 'krone', eye: point(-13, 22, -13), target: point(0, 19, 0), time: 120, weather: 'clear', effect: 'none' },
      { name: 'werkstatt', eye: point(0.4, 6.7, -2), target: point(2.2, 5.5, 3), time: 120, weather: 'clear', effect: 'none' },
      { name: 'truhenlager', eye: point(2, 10.7, 0.2), target: point(-1.6, 9.2, 3), time: 120, weather: 'clear', effect: 'none' },
      { name: 'spanstube', eye: point(2.8, 18.7, 2.2), target: point(-1.5, 17.6, -3), time: 120, weather: 'clear', effect: 'none' },
    ],
  }
})
