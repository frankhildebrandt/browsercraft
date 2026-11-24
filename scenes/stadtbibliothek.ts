import { Block } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const open = parameters.choice('archiv', 'offen', ['offen', 'geschlossen']) === 'offen'
  const island = { seed: 'urban:Quartier 0~normal', biome: 'urban', width: 512, shape: 'square' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'urban-bibliothek')
  if (!p) throw new Error('Die Stadtbibliothek fehlt in dieser Szene.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const z = -p.length + 5
  const entry = [-2, 0, 2].find(x => doorStates[p.writtenBlock(p.world(x, 1, z)) ?? Block.Air]?.kind.id === Block.ArchiveShelf)
  if (entry === undefined) throw new Error('Das drehbare Archivregal fehlt in dieser Szene.')
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 4, cx + 4], z: [cz - 4, cz + 4] },
    expected: { lesegalerie: true, archivOffen: open, paar: true, fundkiste: true },
    build(scene) {
      const { world } = scene
      const lower = p.world(entry, 1, z), upper = p.world(entry, 2, z)
      const shelf = doorStates[world.baseAt(...lower)]!
      if (open) {
        world.set(...lower, shelf.kind.stateId(shelf.facing, true, false))
        world.set(...upper, shelf.kind.stateId(shelf.facing, true, true))
      }
      scene.advance(60)
      const state = doorStates[world.baseAt(...lower)]
      const header = doorStates[world.baseAt(...upper)]
      return {
        lesegalerie: world.baseAt(...p.world(0, 5, 2)) === Block.Air && world.baseAt(...p.world(-p.width + 2, 5, 2)) !== Block.Air,
        archivOffen: state?.open === true,
        paar: state?.kind.id === Block.ArchiveShelf && state.kind === header?.kind && state.open === header?.open && header.upper,
        fundkiste: p.chests.some(({ at }) => world.baseAt(...at) === Block.Chest && world.chests.hasItems(at)),
      }
    },
    views: [
      { name: 'stadtbibliothek', eye: at(12, 13, p.length + 17), target: at(0, 6, p.length - 5), time: 139, weather: 'clear' },
      { name: 'lesegalerie', eye: at(-1.3, 7.55, p.length - 1.55), target: at(.3, 6.6, -p.length + 2), time: 168, weather: 'clear' },
      { name: 'archiv', eye: at(entry, 2.65, z + 1.6), target: at(entry, 1.55, z - 4), time: 168, weather: 'clear' },
    ],
  }
})
