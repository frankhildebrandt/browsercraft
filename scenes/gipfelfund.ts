import { ALPINE_EXPEDITIONS_GENERATOR_VERSION, chunkOf, VARIED_TRAILS_GENERATOR_VERSION } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { isTrailSign } from '../src/world/trail-signs'
import { defineScene } from '../tools/scenes/scene'

const sites = {
  schieferwacht: [10, 'Schieferwacht'],
  glockenrast: [16, 'Glockenrast'],
  frostmal: [8, 'Frostmal'],
} as const

export default defineScene(parameters => {
  const site = parameters.choice('fundort', 'schieferwacht', ['schieferwacht', 'glockenrast', 'frostmal', 'hochalmen'] as const)
  if (site === 'hochalmen') {
    return {
      island: { seed: 'e60e5fc5ac24bad9~reich', width: 1024, shape: 'archipelago', biome: 'alpen',
        generator: ALPINE_EXPEDITIONS_GENERATOR_VERSION },
      chunks: { x: [-10, -5], z: [-23, -17] }, lod: 'high',
      views: [{ name: 'gratwegweiser', eye: [-113.6, 223.2, -306.1], target: [-120, 223, -320], time: 128, weather: 'clear' }],
      expected: { wegweiser: 1 },
      build: ({ world }) => ({ wegweiser: [...world.terrain.trailSignBlocks()]
        .filter(([[x, y, z], id]) => isTrailSign(id) && Math.hypot(x + 113.6, y - 223.2, z + 306.1) < 32).length }),
    }
  }
  const [index, name] = sites[site]
  const island = { seed: `alpen:Graubünden-${index}~reich`, width: 768, shape: 'oval',
    generator: VARIED_TRAILS_GENERATOR_VERSION } as const
  const terrain = new Terrain(island.seed, island.generator, island.width, island.shape)
  const summit = terrain.hikingTrails.find(({ cross }) => cross.configuration.get('Fundort') === name)?.cross
  if (!summit) throw new Error('Der Gipfelfund fehlt in dieser Szene.')
  const cx = chunkOf(summit.x), cz = chunkOf(summit.z)
  const eye = summit.world(6, 8, 12)
  eye[1] = Math.max(eye[1], terrain.surface(eye[0], eye[2]) + 4)
  const target = summit.world(0, 2, 0)
  return {
    island, lod: 'high', chunks: { x: [cx - 3, cx + 3], z: [cz - 3, cz + 3] },
    views: [
      { name: 'tag', eye, target, time: 138, weather: 'clear' },
      { name: 'abend', eye, target, time: 241, weather: 'clear' },
    ],
    build: () => ({ fundort: name, gipfel: summit.y }),
  }
})
