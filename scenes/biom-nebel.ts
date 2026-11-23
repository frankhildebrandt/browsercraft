import { Block } from '../src/world/block-ids'
import { Terrain } from '../src/world/terrain'
import type { Vec3 } from '../src/world/grid'
import { defineScene } from '../tools/scenes/scene'

const climates = {
  kronenfall: ['kronenfall:Dornmark 0~reich', 'fog'],
  nebelkrone: ['nebelkrone:Glockenmoor 1~reich', 'graveMist'],
  frostfjord: ['frostfjord:Fjorddunst~normal', 'blizzard'],
  alpen: ['alpen:Gratnebel~normal', 'fog'],
  suedsee: ['suedsee:Regenbucht~normal', 'mistRain'],
  aschelande: ['aschelande:Aschekueste~normal', 'ashfall'],
} as const

export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'kronenfall', ['kronenfall', 'nebelkrone', 'frostfjord', 'alpen', 'suedsee', 'aschelande'])
  const [seed, weather] = climates[biome]
  const island = { seed, biome, shape: 'oval', width: 512 } as const
  const terrain = new Terrain(seed, undefined, island.width, island.shape, biome)
  const x = 31, z = 44
  const eye: Vec3 = [x + .5, terrain.surface(x, z) + 18, z + .5]
  const target: Vec3 = [x + .5, eye[1] - 8, -123]
  const lamps = [29, 92, 203].map(distance => [x, terrain.surface(x, z - distance) + 4, z - distance] as Vec3)
  const time = parameters.integer('zeit', 126, 0, 479)
  return {
    island, chunks: { x: [-2, 2], z: [-10, 3] }, lod: 'standard', detailDistance: 4,
    expected: { lampen: 3 },
    views: [
      { name: 'klar', eye, target, time, weather: 'clear', effect: 'none' },
      { name: 'nebel', eye, target, time, weather, effect: 'mist', weatherTime: 8 },
      { name: 'nur-bodennebel', eye, target, time, weather: 'clear', effect: 'mist', weatherTime: 33 },
    ],
    build(scene) {
      for (const [x, y, z] of lamps) {
        scene.fill([x, y - 2, z], [x, y - 1, z], Block.CutStone)
        scene.write(x, y, z, Block.Glow)
      }
      return { lampen: lamps.filter(cell => scene.world.baseAt(...cell) === Block.Glow).length }
    },
  }
})
