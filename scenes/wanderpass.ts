import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { BIOME_TRAILS_GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const island = { seed: 'grauweite:Landweg 6~reich', width: 768, shape: 'oval', generator: BIOME_TRAILS_GENERATOR_VERSION } as const
const centered = ([x, y, z]: Vec3, height: number): Vec3 => [x + .5, y + height, z + .5]

export default defineScene(() => {
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape)
  const route = terrain.accessRoutes.find(route => route.name === 'Schalenhof der Grauweite')!
  const tunnel = route.cells.filter(cell => cell.work === 'tunnel')
  const bridge = route.cells.filter(cell => cell.work === 'deck')
  const [bx, by, bz] = bridge[Math.floor(bridge.length * .5)].at
  const [x, , z] = tunnel[10].at
  return {
    island, lod: 'high',
    chunks: {
      x: [chunkOf(Math.min(x, bx)) - 1, chunkOf(Math.max(x, bx)) + 1],
      z: [chunkOf(Math.min(z, bz)) - 2, chunkOf(Math.max(z, bz)) + 2],
    },
    views: [
      { name: 'im-felstunnel', eye: centered(tunnel[10].at, 2.6), target: centered(tunnel[4].at, 2.5), weather: 'clear', time: 120 },
      { name: 'bohlenweg', eye: [bx - 8.5, by + 7, bz + 11.5], target: [bx + .5, by + 1, bz + .5], weather: 'clear', time: 142 },
    ],
    expected: { tunnelbeleuchtung: true, brueckenpfeiler: true },
    build(scene) {
      scene.advance(120)
      const { world } = scene
      return {
        tunnelbeleuchtung: tunnel.some(({ at: [x, y, z] }) => !!blocks[world.baseAt(x, y + 4, z)]?.light),
        brueckenpfeiler: bridge.every(({ at, surface }) => world.baseAt(...at) === surface) &&
          bridge.some(({ at: [x, y, z], columnSupport }) => columnSupport && world.baseAt(x, y - 1, z) === Block.Stone),
      }
    },
  }
})
