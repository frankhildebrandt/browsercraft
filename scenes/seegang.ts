import { DockLayout } from '../src/world/dock'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { OCEAN_SURFACE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

export default defineScene(parameters => {
  const weatherQuality = parameters.choice('qualitaet', 'normal', ['normal', 'high', 'ultra'] as const)
  const island = { seed: 'Morgenbucht', biome: 'temperate', width: 256, shape: 'oval' } as const
  const terrain = new Terrain(island.seed, undefined, island.width, island.shape, island.biome)
  const dock = new DockLayout(island.seed, (x, z) => terrain.surface(x, z), island.width)
  const z = dock.moored[2]
  const eye: Vec3 = [-13, OCEAN_SURFACE + 5.4, z - 9]
  const target: Vec3 = [8, OCEAN_SURFACE - .75, z + 11]
  const variants: Record<string, SceneView['weather']> = { flaute: 'clear', wind: 'wind', nieselregen: 'drizzle',
    starkregen: 'rain', sturm: 'monsoonStorm' }
  const lowEye: Vec3 = [-8, OCEAN_SURFACE + 1.55, z - 6]
  const lowTarget: Vec3 = [14, OCEAN_SURFACE - .4, z + 20]
  return {
    island,
    chunks: { x: [-4, 4], z: [Math.max(-8, chunkOf(z) - 5), 7] },
    views: ([
      ...Object.entries(variants).map(([name, weather]) => ({ name, eye, target, weather, weatherTime: 78, time: 116 })),
      { name: 'flaute-wasserlinie', eye: lowEye, target: lowTarget, weather: 'clear', weatherTime: 78, time: 116 },
      { name: 'starkregen-wasserlinie', eye: lowEye, target: lowTarget, weather: 'rain', weatherTime: 78, time: 116 },
      { name: 'starkregen-wasserlinie-spaeter', eye: lowEye, target: lowTarget, weather: 'rain', weatherTime: 81, time: 116 },
    ] satisfies SceneView[]).map(view => ({ ...view, graphics: { weatherQuality } })),
  }
})
