import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(params => {
  const seed = params.choice('insel', '0', ['0', '3'])
  const island = { seed: `alpen:Graubünden-${seed}~reich`, width: 768, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape)
  const [{ hut, cross, ascent }] = terrain.hikingTrails
  const end = ascent.at(-1)!
  const [x, y, z] = ascent[Math.floor(ascent.length * .73)]
  const pathEye = [x - 10, Math.max(y + 14, terrain.surface(x - 10, z + 14) + 4), z + 14] as [number, number, number]
  const hutEye = hut.world(seed === '3' ? -7.5 : 7.5, 5.4, 8.5)
  return {
    island, lod: 'high', chunks: {
      x: [chunkOf(Math.min(end[0], hut.x, x)) - 2, chunkOf(Math.max(end[0], hut.x, x)) + 2],
      z: [chunkOf(Math.min(end[2], hut.z, z)) - 2, chunkOf(Math.max(end[2], hut.z, z)) + 2],
    },
    views: [
      { name: 'almhuette', eye: hutEye, target: hut.world(0, 2.7, 0), time: hut.rotation === 1 ? 177 : 58, weather: 'clear', effect: 'none' },
      { name: 'gipfelkreuz', eye: cross.world(7, 9, 10), target: cross.world(0, 2, 0), time: 118, weather: 'clear' },
      { name: 'laternen', eye: pathEye, target: [x, y + 1, z], time: 241, weather: 'clear' },
    ],
    build: scene => ({ wanderwege: scene.world.terrain.hikingTrails.length, gipfel: end[1] }),
  }
})
