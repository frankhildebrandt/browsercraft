import { blocks } from '../src/blocks/catalog'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import { SHARED_TRAILS_GENERATOR_VERSION, chunkOf, type Vec3 } from '../src/world/grid'
import { suspendedRanges } from '../src/world/suspension-trail'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const island = { seed: 'suedsee:Inselsprung~reich', width: 768, shape: 'archipelago', generator: SHARED_TRAILS_GENERATOR_VERSION } as const
const guards = new Set<number>([Block.HempBridgeGuard, Block.IronBridgeGuard, Block.CopperBridgeGuard])

export default defineScene(() => {
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape)
  const spans = terrain.accessRoutes.flatMap(({ cells }) =>
    [...suspendedRanges(cells)].map(([start, end]) => cells.slice(start, end)))
  const bridge = spans.sort((a, b) => b.length - a.length)[0]
  const [x, y, z] = bridge[Math.floor(bridge.length * .6)].at
  const [bx, , bz] = bridge.at(-1)!.at
  const [ax, , az] = bridge[0].at
  const sideX = ax === bx ? 1 : 0, sideZ = az === bz ? 1 : 0
  const eye: Vec3 = [x + sideX * 22 + .5, y + 16, z + sideZ * 22 + .5]
  return {
    island, lod: 'high', detailDistance: 10,
    chunks: {
      x: [chunkOf(Math.min(ax, bx)) - 2, chunkOf(Math.max(ax, bx)) + 2],
      z: [chunkOf(Math.min(az, bz)) - 2, chunkOf(Math.max(az, bz)) + 2],
    },
    views: [{ name: 'suedsee-haengebruecke', eye, target: [x + .5, y + 1, z + .5], time: 118, weather: 'clear' }],
    expected: { tragfaehig: true, wasserFrei: true, gelaender: true, tragseil: true, laternenMontiert: true },
    build(scene) {
      scene.advance(120)
      const { world } = scene
      return {
        tragfaehig: bridge.every(({ at, surface }) => world.baseAt(...at) === surface),
        wasserFrei: bridge.some(({ at: [px, py, pz], columnSupport }) =>
          !columnSupport && !blocks[world.baseAt(px, py - 1, pz)]?.solid),
        gelaender: bridge.some(({ at: [px, py, pz] }) => [-1, 1].some(side =>
          guards.has(world.baseAt(px + side * sideX, py + 1, pz + side * sideZ)))),
        tragseil: bridge.some(({ at: [px, py, pz] }) => [-1, 1].some(side =>
          [4, 5, 6, 7, 8].some(dy =>
            Boolean(architectureStates.get(world.baseAt(px + side * sideX, py + dy, pz + side * sideZ))?.block.design.faces)))),
        laternenMontiert: bridge.some(({ at: [px, py, pz] }) => [-1, 1].some(side =>
          [6, 7, 8, 9, 10, 11, 12].some(dy => {
            const ex = px + side * sideX, ez = pz + side * sideZ
            return blocks[world.baseAt(ex, py + dy, ez)]?.light &&
              world.baseAt(ex, py + dy - 1, ez) === Block.BridgeSaddle &&
              blocks[world.baseAt(ex, py + dy - 2, ez)]?.solid
          }))),
      }
    },
  }
})
