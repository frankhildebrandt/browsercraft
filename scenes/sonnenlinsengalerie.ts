import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('schloss', 'offen', ['offen', 'geschlossen']) === 'offen'
  const island = { seed: 'sonnengeoden:Expedition 0~reich', width: 1024, shape: 'oval', biome: 'sonnengeoden' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-sunlens-gallery')
  if (!p) throw new Error('Die Sonnenlinsengalerie fehlt in dieser Szene.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z), passage = -p.length + 4
  const eye = at(-16, 14, p.length + 19)
  eye[1] = Math.max(eye[1], terrain.surface(eye[0], eye[2]) + 4)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { kammern: 4, fundkiste: true, durchgangOffen: open, lichtschlossAktiv: open, weg: true },
    build(scene) {
      const { world } = scene
      const lock = p.world(0, 3, passage), seal = p.world(0, 1, passage)
      if (open) world.replaceBlockStates([
        { cell: lock, from: Block.SolarLock, block: Block.LitSolarLock },
        { cell: seal, from: Block.SunstoneBrick, block: Block.Air },
      ])
      scene.advance(60)
      return {
        kammern: Number(p.configuration.get('Kristallkammern')),
        fundkiste: p.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)),
        durchgangOffen: world.baseAt(...seal) === Block.Air, lichtschlossAktiv: world.baseAt(...lock) === Block.LitSolarLock,
        weg: p.configuration.get('Zugang') === 'Ausgeschilderter Weg vom Bootssteg',
      }
    },
    views: [
      { name: 'sonnenlinsengalerie', eye, target: at(0, 4, 0), time: 135, weather: 'clear' },
      { name: 'lichtgalerie', eye: at(-.9, 2.75, p.length - .3), target: at(0, 3.3, passage), time: 171, weather: 'clear' },
      { name: 'lichtschloss', eye: at(0, 2.7, passage + 2.6), target: at(0, 2.4, passage - .7), time: 230, weather: 'clear' },
    ],
  }
})
