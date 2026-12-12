import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `birkenhain:Giebelzeile ${seed}~reich`, width: 768, shape: 'oval', biome: 'birkenhain' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-turf-gables')
  if (!p) throw new Error('Die Giebelzeile fehlt auf dieser Insel. Wähle einen anderen Seed.')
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
      { name: 'fern', eye: point(-22, 16, 62), target: point(0, 3, 4), time: 150, weather: 'clear', effect: 'none' },
      { name: 'hof', eye: point(-9, 4.5, 21), target: point(1, 3, 5), time: 150, weather: 'clear', effect: 'none' },
      { name: 'grasruecken', eye: point(24, 15, -24), target: point(0, 3, -2), time: 130, weather: 'clear', effect: 'none' },
      { name: 'hinterseite', eye: point(-15, 5, -17), target: point(-2, 2.5, -7), time: 130, weather: 'clear', effect: 'none' },
      { name: 'sodengang', eye: point(0, 2.5, 6.5), target: point(0, 2.2, -10), time: 150, weather: 'clear', effect: 'none' },
      { name: 'stube', eye: point(-5.6, 3, -9.2), target: point(6, 1.8, -10.6), time: 150, weather: 'clear', effect: 'none' },
      { name: 'kueche', eye: point(-2, 2.7, -1.4), target: point(-5, 1.8, -5), time: 150, weather: 'clear', effect: 'none' },
      { name: 'schreibstube', eye: point(4.2, 2.8, 2.9), target: point(7, 2, 8), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
