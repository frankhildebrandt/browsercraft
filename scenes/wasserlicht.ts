import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'Wasserlicht 1~normal', biome: 'mondseen', width: 512, shape: 'wild' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const [lake] = terrain.lakes
  const sanctuary = terrain.prefabs.find(feature => feature.design.family === 'sunken-sanctuary' && lake.covers(feature.x, feature.z))!
  const shore: Vec3 = [61.5, terrain.surface(61, -11) + 3.8, -10.5]
  const dive: Vec3 = [59.5, lake.level - 2.2, -26.5]
  const land: Vec3 = [39.2, terrain.surface(39, -19) + 4.4, -18.5]
  const views: SceneView[] = [
    { name: 'ufer', eye: shore, target: [lake.x, lake.level - 1, lake.z], weather: 'clear', time: 350 },
    { name: 'tauchgang', eye: dive, target: [sanctuary.x + .5, sanctuary.y + 1, sanctuary.z + .5], weather: 'clear', time: 350 },
    { name: 'mondkelche', eye: land, target: [35.5, terrain.surface(35, -22) + 1.6, -21.5], weather: 'clear', time: 350 },
  ]
  return {
    island,
    chunks: { x: [chunkOf(lake.x) - 4, chunkOf(lake.x) + 4], z: [chunkOf(lake.z) - 4, chunkOf(lake.z) + 4] },
    expected: { seeLeuchtet: true, landLeuchtet: true, unterWasser: true, bauwesen: true },
    build(scene) {
      scene.advance(60)
      const { world } = scene
      const lights = [...world.loadedLightBlocks()]
      const see = lights.filter(({ cell: [x, y, z], kind }) => kind === 'bloom' && y < lake.level && lake.covers(x, z))
      const wiese = lights.filter(({ kind }) => kind === 'spore')
      const bauwesen = [...sanctuary.overview()].some(([cell, id]) => id === Block.CompassMosaic && world.baseAt(...cell) === id)
      return { seeLeuchtet: see.length > 10, landLeuchtet: wiese.length > 10, unterWasser: world.submerged(...dive),
        bauwesen, pflanzenImSee: see.length, mondkelche: wiese.length, wasserspiegel: lake.level + 1,
        bauwerk: sanctuary.design.name }
    },
    views,
  }
})
