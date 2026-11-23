import { chunkOf, VARIED_TRAILS_GENERATOR_VERSION } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'

const sites = {
  schieferwacht: [10, 'Schieferwacht'],
  glockenrast: [16, 'Glockenrast'],
  frostmal: [8, 'Frostmal'],
} as const

export default defineScene(parameters => {
  const site = parameters.choice('fundort', 'schieferwacht', ['schieferwacht', 'glockenrast', 'frostmal'] as const)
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
