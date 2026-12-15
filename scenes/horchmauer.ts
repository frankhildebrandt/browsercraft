import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `gipsduenen:Horchmauer ${seed}~reich`, width: 768, shape: 'oval', biome: 'gipsduenen' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(site => site.design.id === 'expedition-echo-wall')
  if (!p) throw new Error('Die Horchmauer fehlt auf dieser Insel. Wähle einen anderen Seed.')
  // Views are written for a dish on the right of the wall and mirrored for the other variant.
  const side = p.configuration.get('Horchschale') === 'Rechts der Wand' ? -1 : 1
  const point = (u: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(side * (u - 6), y, z)
    return [wx + .5, wy, wz + .5]
  }
  // The far view looks straight at the mirror, from the bearing that needs the least height to see over the dunes.
  const distance = 50
  const [{ far }] = [-20, -10, 0, 10, 20].map(degrees => {
    const x = Math.sin(degrees * Math.PI / 180), z = -Math.cos(degrees * Math.PI / 180)
    const height = Math.max(14, ...[18, 24, 30, 36, 42, 48].map(step => {
      const [wx, , wz] = p.world(Math.round(x * step), 0, Math.round(z * step))
      return 4 + (terrain.surface(wx, wz) - p.y) * distance / step
    }))
    return { height, far: p.world(Math.round(x * distance), Math.round(height), Math.round(z * distance)) }
  }).sort((a, b) => a.height - b.height)
  // The hour at which the sun stands in front of the mirror, by the direction it faces.
  const time = [110, 40, 110, 200][p.rotation]
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { truhe: true, weganschluss: true },
    build({ world }) {
      return {
        anker: [p.x, p.y, p.z].join(' / '), varianten: [...p.configuration].map(([k, v]) => `${k} ${v}`).join(' · '),
        truhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        weganschluss: p.accessPoints.length === 1,
      }
    },
    views: [
      { name: 'ferne', eye: far, target: point(6, 4, 0), time, weather: 'clear', effect: 'none' },
      { name: 'vorfeld', eye: point(3, 9, -27), target: point(6, 4.5, 0), time, weather: 'clear', effect: 'none' },
      { name: 'schale', eye: point(15, 9, -18), target: point(17, 7, 0), time, weather: 'clear', effect: 'none' },
      { name: 'rufstein', eye: point(-1.5, 1.7, -8), target: point(2, 4.5, 3), time, weather: 'clear', effect: 'none' },
      { name: 'strebengang', eye: point(-9, 14, 24), target: point(-2, 4, 4), time, weather: 'clear', effect: 'none' },
      { name: 'horchstube', eye: point(-2.8, 2.7, 7), target: point(3, 1.8, 5), time, weather: 'clear', effect: 'none' },
      { name: 'rufkammer', eye: point(15.6, .7, 2.8), target: point(21, -.4, -1), time, weather: 'clear', effect: 'none' },
      { name: 'krone', eye: point(-10, 11.7, -1), target: point(8, 9.5, 0), time, weather: 'clear', effect: 'none' },
    ],
  }
})
