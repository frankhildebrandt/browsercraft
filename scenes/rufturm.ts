import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `nebelwald:Rufturm ${seed}~reich`, width: 768, shape: 'oval', biome: 'nebelwald' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-call-tower')
  if (!p) throw new Error('Der Rufturm fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'fernblick', eye: point(38, 20, 46), target: point(0, 13, 0), time: 90, weather: 'clear', effect: 'none' },
      { name: 'vorplatz', eye: point(10, 5, 25), target: point(0, 12, 0), time: 130, weather: 'clear', effect: 'none' },
      { name: 'daecher', eye: point(-16, 21, 16), target: point(0, 17, 0), time: 120, weather: 'clear', effect: 'none' },
      { name: 'feuerhalle', eye: point(0.6, 2.8, 5.4), target: point(-0.2, 1.8, -2), time: 120, weather: 'clear', effect: 'none' },
      { name: 'rufboden', eye: point(0.4, 8.8, 4.3), target: point(0.2, 7.4, -2), time: 120, weather: 'clear', effect: 'none' },
      { name: 'kerbboden', eye: point(0.3, 14.9, 3.3), target: point(-0.2, 14.2, -2), time: 120, weather: 'clear', effect: 'none' },
      { name: 'trommelstube', eye: point(-2.1, 20.7, -2.1), target: point(0.2, 19.5, 1.2), time: 120, weather: 'clear', effect: 'none' },
      { name: 'schacht', eye: point(1, 1.8, 1.2), target: point(0, 12, 0.3), time: 120, weather: 'clear', effect: 'none' },
    ],
  }
})
