import { Block } from '../src/world/block-ids'
import { CAVE_GENERATOR_VERSION } from '../src/world/grid'
import { defineScene, type SceneRecipe } from '../tools/scenes/scene'

const island = { seed: 'temperate:Schacht~reich', width: 512, biome: 'temperate', shape: 'oval',
  generator: CAVE_GENERATOR_VERSION } as const

export default defineScene((parameters): SceneRecipe => {
  const site = parameters.choice('ort', 'klamm', ['klamm', 'stollen'] as const)
  if (site === 'stollen') {
    return {
      island, chunks: { x: [-2, 2], z: [-3, 1] },
      views: [{ name: 'untertage', eye: [9, -3.3, -6.5], target: [8.5, -3.6, -15], time: 125 }],
      expected: { schienen: true, abgeschirmt: true },
      build: ({ world }) => ({ schienen: world.read(8, -5, -15) === Block.MineTrack,
        abgeschirmt: world.skyColumn(8, -15).roof > 20 }),
    }
  }
  return {
    island, chunks: { x: [-1, 2], z: [2, 6] },
    views: [{ name: 'klamm', eye: [18, 96, 70], target: [15, 82, 54], time: 125, weather: 'clear' }],
    expected: { kopffrei: true, ausgeschildert: true },
    build: ({ world }) => {
      const entrance = world.terrain.caveEntrances.find(site => site.kind === 'gorge')!
      const [x, y, z] = entrance.opening
      return {
        kopffrei: world.read(x, y + 1, z) === Block.Air && world.read(x, y + 2, z) === Block.Air,
        ausgeschildert: [...world.terrain.trailSignBlocks()].some(([at]) =>
          world.terrain.trailDirections(at)?.some(direction => direction.name === entrance.name)),
      }
    },
  }
})
