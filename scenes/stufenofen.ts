import { chunkOf, type Vec3 } from '../src/world/grid'
import { planBays, terraceLevel, YARD_DEPTH } from '../src/world/prefabs/island/parts/dragon-kiln/plan'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const biomes = ['smaragdtal'] as const

export default defineScene(parameters => {
  const biome = biomes[parameters.integer('biom', 0, 0, biomes.length - 1)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${biome}:Stufenofen ${seed}~reich`, width: 768, shape: 'oval', biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === 'expedition-dragon-kiln')
  if (!p) throw new Error('Der Stufenofen fehlt auf dieser Insel. Wähle einen anderen Seed.')
  const level = terraceLevel(p)
  const bays = planBays({ ground: (x, z) => p.ground(x, z) - level }, Number(p.configuration.get('Kammern')))
  const head = bays[bays.length - 1], inner = bays[bays.length - 2]
  /** World position in the frame of the upper terrace. */
  const point = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, level + y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { truhe: true, weganschluss: true },
    build({ world }) {
      return {
        anker: [p.x, p.y, p.z].join(' / '), varianten: [...p.configuration].map(([k, v]) => `${k} ${v}`).join(' · '),
        stufen: bays.map(bay => bay.floor).join(' / '),
        truhe: p.chests.length === 1 && world.chests.hasItems(p.chests[0].at),
        weganschluss: p.accessPoints.length === 1,
      }
    },
    views: [
      { name: 'hang', eye: point(38, head.floor + 26, -42), target: point(0, head.floor / 2 + 3, -2), time: 125, weather: 'clear', effect: 'none' },
      { name: 'scherbenhalde', eye: point(20, head.floor + 11, head.z0 - 12), target: point(4, head.floor + 4, head.z0 + 9), time: 125, weather: 'clear', effect: 'none' },
      { name: 'feuermaul', eye: point(-2.5, head.floor + 4, head.z0 - YARD_DEPTH - 5), target: point(.8, head.floor + 3.6, head.z0 + 3), time: 226, weather: 'clear', effect: 'none' },
      { name: 'kammern', eye: point(0, inner.floor + 2.4, inner.z0 + .2), target: point(0, inner.floor + 5.4, inner.z0 + 13), time: 125, weather: 'clear', effect: 'none' },
      { name: 'terrasse', eye: point(5, 9, 32), target: point(-1, 3, 12), time: 150, weather: 'clear', effect: 'none' },
      { name: 'drehstube', eye: point(-5.9, 2.8, 17.6), target: point(-9.5, 1.6, 15.2), time: 125, weather: 'clear', effect: 'none' },
      { name: 'schuergang', eye: point(-3.5, 2.7, 10.5), target: point(-3.6, -2.5, -4), time: 125, weather: 'clear', effect: 'none' },
    ],
  }
})
