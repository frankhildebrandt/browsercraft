import { toggledGate } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const weather = parameters.choice('wetter', 'gewitter', ['gewitter', 'ruhig']) === 'gewitter' ? 'thunder' : 'clear'
  const island = { seed: 'donnerweiden:Expedition 1~reich', width: 1024, shape: 'oval', biome: 'donnerweiden' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-thunder-ring')
  if (!p) throw new Error('Der Windring fehlt in dieser Szene.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const floor = -Number(p.configuration.get('Kammertiefe'))
  const bank = Math.sign(Number(p.configuration.get('Treppenachse')))
  const eye = at(-17, 16, p.length + 21)
  eye[1] = Math.max(eye[1], terrain.surface(eye[0], eye[2]) + 4)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { wetterkammern: 4, sammler: 2, fundkiste: true, torGeoeffnet: true, trocken: true },
    build(scene) {
      const { world } = scene
      const gate = p.world(bank * 4, floor + 1, -2)
      const open = toggledGate(world.baseAt(...gate))
      if (open !== undefined) world.set(...gate, open)
      scene.advance(60)
      return {
        wetterkammern: Number(p.configuration.get('Wetterkammern')),
        sammler: [p.world(0, 2, 0), p.world(0, floor + 2, -2)].filter(cell => world.baseAt(...cell) === Block.WindCollector).length,
        fundkiste: p.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)),
        torGeoeffnet: open !== undefined && world.baseAt(...gate) === open, trocken: !world.submerged(...at(0, floor + 2, 0)),
      }
    },
    views: [
      { name: 'windring', eye, target: at(0, 2, 0), time: 166, weather, weatherTime: 31 },
      { name: 'wetterkammer', eye: at(1.4, floor + 2.65, 3), target: at(0, floor + 2.65, -2), time: 166, weather, weatherTime: 31 },
      { name: 'wetterarchiv', eye: at(bank * 1.9, floor + 2.65, -2), target: at(bank * 7, floor + 1.65, -2), time: 166, weather, weatherTime: 31 },
    ],
  }
})
