import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { waterStrength } from '../src/world/water-level'
import { cellCenter, PrefabVisit } from '../tools/scenes/prefab-visit'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 766, 0, 1000)
  const allotment = parameters.choice('wiesen', 'beide', ['trocken', 'heu', 'kraut', 'beide'])
  const island = { seed: `alpen:Wasserkehr ${seed}~reich`, width: 768, shape: 'oval' } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape).prefabs.find(s => s.design.id === 'suonensteg')
  if (!p) throw new Error(`Kein Suonensteg auf ${island.seed}`)
  const point = (x: number, y: number, z: number) => cellCenter(p.world(x, y, z))
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const day = { time: 160, weather: 'clear', effect: 'none' } as const
  const hay = allotment === 'heu' || allotment === 'beide'
  const herbs = allotment === 'kraut' || allotment === 'beide'
  return {
    island, lod: 'high', detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { heuwiese: hay, krautwiese: herbs, getrennt: true, heuschutz: hay, krautschutz: herbs },
    build({ world, simulation }) {
      const visit = new PrefabVisit(p, simulation)
      for (const stop of visit.approach.slice(1)) visit.walk(stop)
      const route = [point(0, 7, 4), point(0, 7, 0), point(-14, 7, 0), point(0, 7, 0), point(3, 7, -1), point(7, 7, -2)]
      for (const stop of route) visit.walk(stop)
      const wet = (z: number) => waterStrength(world.voxelAt(...p.world(16, 2, z))) > 0
      const settle = () => { for (let i = 0; i < 140; i++) world.water.advance(1 / 15) }
      settle()
      const dry = !wet(-5) && !wet(1)
      if (hay) visit.use(7, 8, -5)
      settle()
      const separate = dry && wet(-5) === hay && !wet(1)
      if (herbs) visit.use(7, 8, 1)
      settle()
      for (const stop of [route[4], route[3], route[0], ...[...visit.approach].reverse()]) visit.walk(stop)
      return { form: String(p.configuration.get('Felsfassung')), anker: [p.x, p.y, p.z, p.rotation].join(' / '),
        heuwiese: wet(-5), krautwiese: wet(1), getrennt: separate,
        heuschutz: world.read(...p.world(7, 8, -5)) === Block.OpenSalternValve,
        krautschutz: world.read(...p.world(7, 8, 1)) === Block.OpenSalternValve }
    },
    views: [
      { ...day, name: 'dursthang', eye: point(-19, 14, 23), target: point(-2, 6.5, -2) },
      { ...day, name: 'steg', eye: point(-1.9, 8.8, -.7), target: point(-13, 6.7, -2.5) },
      { ...day, name: 'kragholz', eye: point(-9, 3.8, 6.8), target: point(-11, 5.2, -4) },
      { ...day, name: 'stube', eye: point(1.7, 8.8, 1), target: point(7.5, 8.1, -3) },
      { ...day, name: 'wasserkehr', eye: point(22, 12, 4), target: point(10, 5, -2.1) },
    ],
  }
})
