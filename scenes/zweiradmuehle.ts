import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { MillingShift } from '../tools/scenes/milling-shift'
import { cellCenter } from '../tools/scenes/prefab-visit'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 17, 0, 1000)
  const power = parameters.choice('antrieb', 'beide', ['mehl', 'gerste', 'beide', 'aus'])
  const island = { seed: `alpen:Klopftakt ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(s => s.design.id === 'klopfstein-mill')
  if (!p) throw new Error(`Keine Zweiradmühle auf ${island.seed}`)
  const point = (x: number, y: number, z: number) => cellCenter(p.world(x, y, z))
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: 138, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { getrennt: true, mehl: 2, gerstenmasse: 1, mahlrad: ['mehl', 'beide'].includes(power), stampfrad: ['gerste', 'beide'].includes(power) },
    build({ simulation }) {
      return { form: String(p.configuration.get('Radstube')), anker: [p.x, p.y, p.z, p.rotation].join(' / '),
        ...new MillingShift(p, simulation).work(power) }
    },
    views: [
      { ...day, name: 'muehle', eye: point(16, 11, 24), target: point(0, 4.8, 0) },
      { ...day, name: 'raeder', eye: point(-2, 4.8, 15), target: point(0, 3, 3.8) },
      { ...day, name: 'strauberrad', eye: point(-8.1, 3.9, 10.1), target: point(-4.9, 2.4, 4.7) },
      { ...day, name: 'schuetzen', eye: point(1.7, 4.1, 3.1), target: point(5.1, 3.2, 1.9) },
      { ...day, name: 'mahlgang', eye: point(-.8, 3.9, -6.8), target: point(-5.4, 3.6, -3) },
      { ...day, name: 'stampfe', eye: point(1.7, 3.8, -6.8), target: point(5.1, 3.7, -3) },
      { ...day, name: 'stube', eye: point(1.5, 4, -.6), target: point(-1.6, 3.3, -8.3) },
    ],
  }
})
