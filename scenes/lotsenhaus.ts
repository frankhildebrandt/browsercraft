import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const active = parameters.choice('signal', 'an', ['an', 'aus']) === 'an'
  const island = { seed: 'suedsee:Küstenfeuer 16~reich', biome: 'suedsee', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'landmark-lotsenhaus')
  if (!p) throw new Error('Das Lotsenhaus fehlt in dieser Szene.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const tower = Number(p.configuration.get('Turmachse'))
  const fireY = Number(p.configuration.get('Signalhöhe'))
  const camera = at(-15, 13, 32)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 6)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { wegeanschluss: true, fundkiste: true, leuchtet: active, signalStabil: true, meer: true },
    build(scene) {
      const { world } = scene
      const lens = p.world(tower, fireY, -1)
      const desired = active ? Block.LitCoastLens : Block.CoastLens
      if (world.baseAt(...lens) !== desired) world.set(...lens, desired)
      scene.advance(60)
      return {
        wegeanschluss: p.configuration.get('Zugang') === 'Ausgeschilderter Weg vom Bootssteg',
        meer: Array.from({ length: 40 }, (_, i) => p.world(0, 0, p.length + i + 1)).some(([x, , z]) =>
          terrain.waterlineAt(x, z) === WATERLINE && terrain.surface(x, z) < WATERLINE),
        fundkiste: p.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)),
        leuchtet: Boolean(blocks[world.baseAt(...lens)]?.light), signalStabil: world.baseAt(...lens) === desired,
      }
    },
    views: [
      { name: 'lotsenhaus', eye: camera, target: at(0, 8, 0), time: 138, weather: 'clear' },
      { name: 'kuestenfeuer', eye: at(tower - .9, fireY + .45, 2.3), target: at(tower, fireY + .35, -1), time: 243, weather: 'clear' },
    ],
  }
})
