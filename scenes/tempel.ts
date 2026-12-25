import type { IslandBiome } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'

type Look = Omit<SceneView, 'eye' | 'target'>
const day: Omit<Look, 'name'> = { time: 145, weather: 'clear', effect: 'none' }

const temples = {
  zikkurat: { id: 'expedition-ziggurat', biome: 'wueste', views: [
    { name: 'zikkurat', eye: [-22, 21, 44], target: [0, 8, 2], ...day },
    { name: 'schrein', eye: [0, 17.6, 9], target: [0, 17, -3], ...day },
    { name: 'grabhalle', eye: [1.5, 2.8, 3.6], target: [-0.6, 1.4, -7], ...day },
  ] },
  feuertempel: { id: 'expedition-fire-temple', biome: 'mediterran', views: [
    { name: 'feuertempel', eye: [-17, 16, 28], target: [0, 5, 0], ...day },
    { name: 'altar', eye: [0, 2.7, 8], target: [0, 3.2, 0], ...day },
  ] },
  felsentempel: { id: 'buried-temple', biome: 'temperate', views: [
    { name: 'felsentempel', eye: [-3, 3.5, 17], target: [0, 6, 0], ...day },
    { name: 'halle', eye: [0, 3, -2.5], target: [0, 2.4, -12], ...day },
  ] },
} as const satisfies Record<string, { id: string; biome: IslandBiome; views: readonly SceneView[] }>

/** Show one of the ancient temples on the first island of its series that has room for it. */
export default defineScene(parameters => {
  const temple = temples[parameters.choice('tempel', 'zikkurat', ['zikkurat', 'feuertempel', 'felsentempel'] as const)]
  const seed = parameters.integer('seed', 0, 0, 1000)
  const island = { seed: `${temple.biome}:Tempel ${seed}~reich`, width: 768, shape: 'oval', biome: temple.biome } as const
  const p = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
    .prefabs.find(site => site.design.id === temple.id)
  if (!p) throw new Error('Auf dieser Insel fehlt der Tempel. Wähle einen anderen Seed.')
  const point = ([x, y, z]: Vec3): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 6, chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    expected: { truhen: true },
    build(scene) {
      const { world } = scene
      if (p.design.underground) for (const [x, z] of [[-5, 4], [5, 4], [-3, 14], [3, 14], [0, -4]] as const) {
        const [wx, wy, wz] = p.world(x, 1, z)
        if (world.voxelAt(wx, wy, wz) === Block.Air) scene.write(wx, wy, wz, Block.Torch)
      }
      return { anker: [p.x, p.y, p.z].join(' / '), truhen: p.chests.every(({ at }) => world.chests.hasItems(at)) }
    },
    views: temple.views.map(({ eye, target, ...view }) => ({ ...view, eye: point([...eye]), target: point([...target]) })),
  }
})
