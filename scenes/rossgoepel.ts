import { chunkOf, type Vec3 } from '../src/world/grid'
import { AXIS } from '../src/world/prefabs/island/definitions/expeditions/horse-whim'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `nadelwald:Rossgöpel ${seed}~reich`, width: 768, shape: 'oval', biome: 'nadelwald' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-horse-whim')
  if (!p) throw new Error('Der Rossgöpel fehlt auf dieser Insel. Wähle einen anderen Seed.')
  // Measured from the whim's axis, like the building parts.
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z + AXIS)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { truhe: true, weganschluss: true },
    build({ world }) {
      return {
        anker: [p.x, p.y, p.z].join(' / '), varianten: [...p.configuration].map(([k, v]) => `${k} ${v}`).join(' · '),
        drehung: p.rotation,
        truhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        weganschluss: p.accessPoints.length === 1,
      }
    },
    views: [
      { name: 'fern', eye: point(44, 27, 40), target: point(0, 6, -4), time: 140, weather: 'clear', effect: 'none' },
      { name: 'flanke', eye: point(-27, 13, -8), target: point(0, 6, -6), time: 130, weather: 'clear', effect: 'none' },
      { name: 'flanke-ost', eye: point(26, 14, 2), target: point(0, 6, -6), time: 130, weather: 'clear', effect: 'none' },
      { name: 'einfahrt', eye: point(9, 8, 24), target: point(0, 6, 0), time: 140, weather: 'clear', effect: 'none' },
      { name: 'rennbahn', eye: point(3.5, 2, 6.2), target: point(-1, 5, -3), time: 150, weather: 'clear', effect: 'none' },
      { name: 'haengebank', eye: point(2.2, 3.3, -6.4), target: point(-.8, 2.6, -14), time: 150, weather: 'clear', effect: 'none' },
      { name: 'stollen', eye: point(-.4, -9.4, -8.6), target: point(0, -9.8, 2), time: 150, weather: 'clear', effect: 'none' },
    ],
  }
})
