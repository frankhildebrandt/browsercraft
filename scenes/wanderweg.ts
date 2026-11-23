import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(() => {
  const island = { seed: 'alpen:Graubünden-0~reich', width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const [{ hut, cross, ascent }] = terrain.hikingTrails
  const end = ascent.at(-1)!
  const [x, y, z] = ascent[Math.floor(ascent.length * .73)]
  const pathEye = [x - 10, Math.max(y + 14, terrain.surface(x - 10, z + 14) + 4), z + 14] as [number, number, number]
  return {
    island, lod: 'high', chunks: {
      x: [chunkOf(end[0]) - 2, chunkOf(hut.x) + 2],
      z: [chunkOf(end[2]) - 2, chunkOf(hut.z) + 2],
    },
    views: [
      { name: 'almhuette', eye: hut.world(7, 8, 11), target: hut.world(0, 2, 0), time: 118, weather: 'clear' },
      { name: 'gipfelkreuz', eye: cross.world(7, 9, 10), target: cross.world(0, 2, 0), time: 118, weather: 'clear' },
      { name: 'laternen', eye: pathEye, target: [x, y + 1, z], time: 241, weather: 'clear' },
    ],
    build: scene => ({ wanderwege: scene.world.terrain.hikingTrails.length, gipfel: end[1] }),
  }
})
