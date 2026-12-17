import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const sites = {
  turm: ['mediterran', 0, 'outpost-30', -10, 8, 15],
  beet: ['herbstwald', 0, 'outpost-24', 4, 6, 10],
  hof: ['klippen', 0, 'outpost-50', 10, 11, 13],
  laube: ['wueste', 0, 'outpost-15', 8, 6, 11],
  mal: ['perlenlagune', 1, 'outpost-2', 9, 7, 11],
  ring: ['temperate', 0, 'outpost-42', -6, 6, 8],
  steg: ['birkenhain', 0, 'outpost-38', -3, 4, 7],
  tor: ['alpen', 1, 'outpost-9', 2, 4, 8],
  pfahlhaus: ['mediterran', 0, 'stilt-house-2', 13, 9, 13],
  warte: ['steppe', 0, 'shore-tower-2', 17, 12, -16],
  mole: ['alpen', 0, 'breakwater-2', -12, 0, 20],
  bake: ['suedsee', 0, 'beacon-4', -11, 9, 13],
  tempel: ['suedsee', 0, 'sunken-sanctuary-3', -7, 6, 11],
  kai: ['suedsee', 1, 'drowned-berth-6', 7, 6, 10],
} as const

/** Visit a real site with its original vegetation, approach and loot. */
export default defineScene(parameters => {
  const name = parameters.choice('ort', 'turm', Object.keys(sites) as (keyof typeof sites)[])
  const [biome, index, id, dx, dy, dz] = sites[name]
  const island = { seed: `${biome}:Feldstudie ${index}~reich`, width: 512, shape: index ? 'wild' : 'oval', biome } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, biome)
  const p = terrain.surfacePrefabs.find(p => p.design.id === id)
  if (!p) throw new Error(`${id} fehlt auf ${island.seed}`)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  const [x, y, z] = p.world(dx, dy, dz)
  const eye: Vec3 = [x + .5, y, z + .5]
  const [tx, ty, tz] = name === 'mole'
    ? p.world(0, WATERLINE + 2 - p.y, Number(p.configuration.get('Wasserzugang')))
    : p.world(0, (p.topY - p.y) * .45, 0)
  const target: Vec3 = [tx + .5, ty, tz + .5]
  return {
    island, detailDistance: 6,
    chunks: {
      x: [Math.max(chunkOf(terrain.minX), cx - 5), Math.min(chunkOf(terrain.maxX), cx + 5)],
      z: [Math.max(chunkOf(terrain.minZ), cz - 5), Math.min(chunkOf(terrain.maxZ), cz + 5)],
    },
    views: [{ name, eye, target, time: 166, weather: 'clear', effect: 'none' }],
    expected: { vorrat: true, tauchgang: p.design.site === 'reef' },
    build(scene) {
      scene.advance(60)
      const { world } = scene
      return {
        ort: p.design.name, x: p.x, y: p.y, z: p.z, tauchgang: world.submerged(...eye),
        vorrat: p.chests.some(({ at }) => world.read(...at) === Block.Chest && world.chests.hasItems(at)),
      }
    },
  }
})
