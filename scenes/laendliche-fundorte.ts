import { prefabDetails } from '../src/render/prefab-details'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneView } from '../tools/scenes/scene'

const examples = {
  hof: ['mediterran', 21, 'bauernhof'],
  scheune: ['temperate', 5, 'scheune'],
  zelte: ['steppe', 29, 'zeltlager'],
  denkmal: ['mediterran', 5, 'platzdenkmal'],
  gipfel: ['alpen', 34, 'gipfelwarte'],
  karawanserei: ['mediterran', 13, 'karawanserei'],
} as const

export default defineScene(parameters => {
  const kind = parameters.choice('ort', 'hof', ['hof', 'scheune', 'zelte', 'denkmal', 'gipfel', 'karawanserei'] as const)
  const [biome, index, id] = examples[kind]
  const inn = kind === 'karawanserei'
  const summit = kind === 'gipfel'
  const island = { seed: summit ? `${biome}:Himmelskuppel ${index}~reich` : `Lichtung ${index}~${inn ? 'reich' : 'normal'}`,
    width: 768, shape: summit ? 'oval' : 'wild', biome } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const feature = terrain.prefabs.find(p => p.design.id === `landmark-${id}`)
  if (!feature) throw new Error('Der Fundort fehlt auf dieser Insel.')
  const { x, y, z, topY, minX, minZ, maxX, maxZ } = feature
  const camera = (ox: number, height: number, oz: number): Vec3 => {
    const [wx, wy, wz] = feature.world(ox, height, oz)
    return [wx + .5, Math.max(wy, terrain.surface(wx, wz) + 3), wz + .5]
  }
  const height = topY - y
  const eye = kind === 'zelte' ? camera(9, 22, 16) : inn ? camera(19, 24, 27) : camera(18, 8 + height * .65, 26)
  const views: SceneView[] = [{ name: kind, eye, target: [x + .5, y + height * .4, z + .5], time: 150, weather: 'clear' }]
  if (inn) {
    const centered = ([wx, wy, wz]: Vec3): Vec3 => [wx + .5, wy, wz + .5]
    const gate = Number(feature.configuration.get('Torachse'))
    views.push({ ...views[0], name: 'innenhof', eye: centered(feature.world(gate, 2.7, feature.length - 1)),
      target: centered(feature.world(-1, 2, -feature.length + 3)) })
  }
  return {
    island, detailDistance: 6,
    chunks: { x: [chunkOf(minX) - 2, chunkOf(maxX) + 2], z: [chunkOf(minZ) - 2, chunkOf(maxZ) + 2] },
    expected: { stabil: true, beschriftet: true },
    build(scene) {
      scene.advance(120)
      return {
        variante: prefabDetails(feature).join(' | '),
        stabil: [...feature.overview()].every(([cell, block]) => scene.world.baseAt(...cell) === block),
        beschriftet: terrain.prefabAt([x + .5, y + 1, z + .5]) === feature,
      }
    },
    views,
  }
})
