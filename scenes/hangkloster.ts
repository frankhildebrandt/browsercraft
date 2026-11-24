import { toggledGate } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'alpen:Felskapelle 18~reich', biome: 'alpen', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'landmark-hangkloster')
  if (!p) throw new Error('Das Hangkloster fehlt in dieser Szene.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const floor = -Number(p.configuration.get('Felskammern-Tiefe'))
  const court = at(17, 13, p.length + 19)
  court[1] = Math.max(court[1], terrain.surface(court[0], court[2]) + 4)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { fundkiste: true, felskammern: 4, felskammerTrocken: true, steintor: true, weg: true },
    build(scene) {
      const { world } = scene
      const gate = p.world(0, floor + 1, -2)
      const closed = world.baseAt(...gate)
      const open = toggledGate(closed)
      if (open !== undefined) world.set(...gate, open)
      scene.advance(60)
      return {
        fundkiste: p.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)),
        felskammern: Number(p.configuration.get('Felskammern')), felskammerTrocken: !world.submerged(...at(0, floor + 2, -6)),
        steintor: closed === Block.StoneGate + p.rotation % 2 && world.baseAt(...gate) === open,
        weg: p.configuration.get('Zugang') === 'Ausgeschilderter Weg vom Bootssteg',
      }
    },
    views: [
      { name: 'hangkloster', eye: court, target: at(0, 5, 0), time: 131, weather: 'clear' },
      { name: 'pilgerhalle', eye: at(2, 2.65, p.length - .5), target: at(0, 4, -p.length), time: 157, weather: 'clear' },
      { name: 'reliquienkammer', eye: at(0, floor + 2.65, -2.9), target: at(0, floor + 1.6, -7), time: 189, weather: 'clear' },
    ],
  }
})
