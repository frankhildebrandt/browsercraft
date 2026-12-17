import { Block } from '../src/world/block-ids'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'

const examples = {
  bergsee: { index: 30, biome: 'alpen', family: 'beacon', offset: [11, 20, -30] },
  wald: { index: 4, biome: 'mammutwald', family: 'woodland-hut', offset: [-19, 11, 13] },
  kueste: { index: 10, biome: 'suedsee', family: 'stilt-house', offset: [14, 11, 17] },
  riff: { index: 0, biome: 'suedsee', family: 'reef', offset: [8, 4, 9] },
  galerie: { index: 0, biome: 'perlenlagune', family: 'reef-landmark', offset: [0, 0, 0] },
} as const

export default defineScene(parameters => {
  const place = parameters.choice('ort', 'bergsee', ['bergsee', 'wald', 'kueste', 'riff', 'galerie'] as const)
  const gallery = place === 'galerie'
  const diving = place === 'riff' || gallery
  const { biome, index, family, offset } = examples[place]
  const island = { seed: `Lichtung ${index}~${gallery ? 'reich' : 'normal'}`, shape: 'wild', width: gallery ? 768 : 512, biome } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const feature = terrain.prefabs.find(prefab => prefab.design.family === family &&
    (place !== 'bergsee' || (prefab.y > 60 && terrain.lakes.some(lake => lake.covers(prefab.x, prefab.z)))))!
  const { x, y, z } = feature
  const centered = ([wx, wy, wz]: Vec3): Vec3 => [wx + .5, wy, wz + .5]
  const eye: Vec3 = gallery ? centered(feature.world(-9, 7, feature.length + 8))
    : [x + offset[0], Math.max(y + offset[1], terrain.surface(x + offset[0], z + offset[2]) + 2), z + offset[2]]
  const lake = place === 'bergsee' ? terrain.lakes.find(lake => lake.covers(x, z)) : undefined
  const views: SceneView[] = [{ name: place, eye, target: [x + .5, y + 2, z + .5], time: 138, weather: 'clear' }]
  if (gallery) {
    const span = Number(feature.configuration.get('Arkadenspannweite'))
    views.push({ ...views[0], name: 'arkadengang', eye: centered(feature.world(0, 3.2, feature.length - 1)),
      target: centered(feature.world(0, 2, -feature.length + 3)) })
    views.push({ ...views[0], name: 'gezeitenprisma', eye: centered(feature.world(span - 4, 3.7, feature.length - 4)),
      target: centered(feature.world(span - 1, 3, feature.length - 2)) })
  }
  return {
    island,
    chunks: { x: [chunkOf(x) - 4, chunkOf(x) + 4], z: [chunkOf(z) - 4, chunkOf(z) + 4] },
    expected: { detailGeladen: true, ...(lake && { bergseeVoll: true }), ...(diving && { tauchansicht: true }),
      ...(gallery && { perlenGeborgen: true }) },
    build(scene) {
      scene.advance(60)
      const { world } = scene
      return {
        prefab: feature.design.name,
        detailGeladen: [...feature.overview()].every(([cell, block]) => world.baseAt(...cell) === block),
        ...(lake && { bergseeVoll: world.baseAt(lake.x, lake.level, lake.z) === Block.Water, wasserspiegel: lake.level + 1 }),
        ...(diving && { tauchansicht: views.every(view => world.submerged(...view.eye)) }),
        ...(gallery && { perlenGeborgen: feature.chests.some(({ at }) => world.read(...at) === Block.Chest && world.chests.hasItems(at)) }),
      }
    },
    views,
  }
})
