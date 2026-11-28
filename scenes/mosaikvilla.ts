import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const isCovered = (id: number) => id >= Block.CoveredMosaic && id < Block.CoveredMosaic + 4

export default defineScene(parameters => {
  const cleaned = parameters.choice('mosaik', 'frei', ['frei', 'verstaubt']) === 'frei'
  const biome = parameters.choice('biom', 'temperate', ['temperate', 'mediterran'])
  const seed = parameters.integer('seed', biome === 'temperate' ? 24 : 2, 0, 64)
  const island = { seed: `${biome}:Mosaikhof ${seed}~reich`, biome, width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'landmark-mosaikvilla')
  if (!p) throw new Error('Die Mosaikvilla fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const floor = Array.from({ length: 9 }, (_, row) => Array.from({ length: 9 }, (_, column) => [column - 4, row - 4])).flat()
  const cover = floor.filter(([x, z]) => isCovered(p.writtenBlock(p.world(x, 0, z)) ?? Block.Air))
  const camera = at(-18, 20, p.length + 16)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 9)
  const cx = chunkOf(p.x), cz = chunkOf(p.z), gate = Number(p.configuration.get('Torachse'))
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { staubplatten: cleaned ? 0 : cover.length, fundkisten: 2, begehbarerHof: true },
    build(scene) {
      const { world, simulation } = scene
      if (cleaned) {
        const session = new Session(world.id, p.design.name, island.seed, 'collect', undefined, simulation)
        const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
        for (const [x, z] of cover) {
          const tile = p.world(x, 0, z)
          session.player.teleport({ position: at(x, 1, z + 2), yaw: -p.rotation * Math.PI / 2, pitch: -.69 })
          use.step({ mine: false, place: true, interact: true, force: false }, .25, tile)
        }
      }
      scene.advance(45)
      return {
        staubplatten: floor.filter(([x, z]) => isCovered(world.baseAt(...p.world(x, 0, z)))).length,
        fundkisten: p.chests.filter(({ at }) => world.chests.hasItems(at)).length,
        begehbarerHof: floor.every(([x, z]) => world.baseAt(...p.world(x, 1, z)) === Block.Air),
        varianten: Array.from(p.configuration, ([key, value]) => `${key} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'mosaikvilla', eye: camera, target: at(0, 3.8, 0), time: 141, weather: 'clear' },
      { name: 'mosaikbild', eye: at(1.9, 12, 4.4), target: at(0, 0, -.38), time: 127, weather: 'clear' },
      { name: 'saeulenhof', eye: at(gate - .7, 3.7, p.length - 3), target: at(.2, 1.2, -.6), time: 167, weather: 'clear' },
    ],
  }
})
