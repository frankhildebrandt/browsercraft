import { blocks } from '../src/blocks/catalog'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const seed = parameters.integer('seed', 0, 0, 32)
  const island = { seed: `hafermark:Expedition ${seed}~reich`, biome: 'hafermark', width: 1024, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const p = terrain.prefabs.find(prefab => prefab.design.id === 'expedition-wayfarer-farm')
  if (!p) throw new Error('Der Wegbauernhof fehlt auf dieser Insel.')
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const x = Number(p.configuration.get('Mühlenachse')), z = 4 - p.length
  const bladeY = Number(p.configuration.get('Flügelachse'))
  const placed = [...p.overview()]
  const loaf = placed.find(([, id]) => id === Block.WindgrainLoaf)?.[0]
  if (!loaf) throw new Error('Im Backhaus fehlt der Windkornlaib.')
  const [dx, , dz] = p.world(1, 0, 0)
  const crossX = dx - p.x, crossZ = dz - p.z
  const bank = Math.sign((loaf[0] - p.x) * crossX + (loaf[2] - p.z) * crossZ)
  const bakery: Vec3 = [loaf[0] + .5 - bank * crossX * 2.8 + crossZ * .7, loaf[1] + .7,
    loaf[2] + .5 - bank * crossZ * 2.8 - crossX * .7]
  const camera = at(14, 14, 25)
  camera[1] = Math.max(camera[1], terrain.surface(camera[0], camera[2]) + 8)
  const cx = chunkOf(p.x), cz = chunkOf(p.z)
  return {
    island, detailDistance: 7, chunks: { x: [cx - 5, cx + 5], z: [cz - 5, cz + 5] },
    expected: { mahlstein: true, backhaus: true, kornfunde: 2, fluegel: true, weganschluss: true },
    build({ world }) {
      return {
        mahlstein: blocks[world.baseAt(...p.world(x - 2, 5, z - 1))]?.station === 'mill',
        backhaus: placed.some(([cell, id]) => id === Block.WindgrainLoaf && world.baseAt(...cell) === id),
        kornfunde: p.chests.filter(({ at }) => {
          const chest = world.chests.read(at)
          return chest.count(Item.Windgrain) > 0 || chest.count(Item.WindgrainFlour) > 0
        }).length,
        fluegel: [Block.CanvasLinen, Block.CanvasOchre].some(canvas =>
          placed.filter(([cell, material]) => material === canvas && world.baseAt(...cell) === canvas).length >= 12),
        weganschluss: p.accessPoints.length > 0,
        varianten: Array.from(p.configuration, ([name, value]) => `${name} ${value}`).join(' · '),
      }
    },
    views: [
      { name: 'wegbauernhof', eye: camera, target: at(0, bladeY * .57, 1), time: 137, weather: 'clear' },
      { name: 'muehlenfluegel', eye: at(x - 11, bladeY + 5, 14), target: at(x, bladeY - 1, z + 4), time: 192, weather: 'clear' },
      { name: 'mahlstube', eye: at(x + .45, 6.9, z + 1.4), target: at(x - 2, 5.7, z - 1.4), time: 164, weather: 'clear' },
      { name: 'backhaus', eye: bakery, target: [loaf[0] + .5, loaf[1] + .15, loaf[2] + .5], time: 164, weather: 'clear' },
    ],
  }
})
