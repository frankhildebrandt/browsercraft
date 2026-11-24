import { chunkOf } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const kind = parameters.choice('bauwerk', 'hochbruecke', ['hochbruecke', 'flussbruecke', 'nordwand'] as const)
  const high = kind === 'hochbruecke'
  const island = kind === 'nordwand' ? { seed: 'a57381c1da8d8fc5~reich', width: 1024, shape: 'archipelago', biome: 'alpen' } as const
    : high ? { seed: 'alpen:Drei-Gipfel', width: 1024, shape: 'archipelago', biome: 'alpen' } as const
    : { seed: 'alpen:Hochgrat', width: 768, shape: 'wild', biome: 'alpen' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const bridge = terrain.prefabs.find(feature => feature.design.id === (high ? 'summit-bridge' : 'river-bridge'))
  if (!bridge?.fit) throw new Error('Der Testseed enthält keine passende Brücke.')
  const { x, y, z } = bridge
  const { halfLength, rotation } = bridge.fit
  const along = high ? halfLength * .18 : 11, across = high ? 165 : 21
  return {
    island, lod: 'high', detailDistance: high ? 16 : 6,
    chunks: { x: [chunkOf(bridge.minX) - 2, chunkOf(bridge.maxX) + 2], z: [chunkOf(bridge.minZ) - 2, chunkOf(bridge.maxZ) + 2] },
    views: [
      { name: 'ueberblick', eye: [x + (rotation ? along : -across), y + (high ? 72 : 18), z + (rotation ? across : along)],
        target: [x, y, z], time: 104 },
      { name: 'auf-dem-deck', eye: [x - (rotation ? along : 0), y + 2.68, z - (rotation ? 0 : along)],
        target: [x + (rotation ? along : 0), y + 2.68, z + (rotation ? 0 : along)], time: 104 },
    ],
    build: () => ({ deckhoehe: y, spannweite: halfLength * 2, fluesse: terrain.rivers.length,
      brueckenname: String(bridge.configuration.get('Brückenname') ?? bridge.design.name) }),
  }
})
