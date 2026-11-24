import { homePreview } from '../src/game/home-preview'
import { chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import type { EffectId } from '../src/world/island-effects'
import type { SkyPreset } from '../src/world/night-sky'
import { Terrain } from '../src/world/terrain'
import { defineScene } from '../tools/scenes/scene'
import type { SceneView } from '../tools/scenes/scene'

const biomes = ['alpen', 'suedsee', 'mondseen', 'wueste', 'windklamm'] as const
type Biome = typeof biomes[number]
type Sample = { time: number; weather: SceneView['weather']; sky: SkyPreset; effect: EffectId }

const samples: Record<Biome, Sample> = {
  alpen: { time: 347, weather: 'clouds', sky: 'violetAurora', effect: 'iceDust' },
  suedsee: { time: 113, weather: 'clear', sky: 'pearlSky', effect: 'seaSpray' },
  mondseen: { time: 362, weather: 'clear', sky: 'sporeSky', effect: 'spores' },
  wueste: { time: 107, weather: 'sandstorm', sky: 'quiet', effect: 'sand' },
  windklamm: { time: 187, weather: 'mistRain', sky: 'quiet', effect: 'mist' },
}

export default defineScene(parameters => {
  const biome = parameters.choice('biom', 'mondseen', biomes)
  const weatherQuality = parameters.choice('qualitaet', 'normal', ['normal', 'high', 'ultra'] as const)
  const seed = `${biome}:Atmosphaere`
  const island = { seed, biome, width: 512, shape: 'oval' } as const
  const terrain = new Terrain(seed, undefined, island.width, island.shape, biome)
  const { eye: preview, yaw } = homePreview(terrain, seed)
  const eye: Vec3 = [preview[0], preview[1] + (biome === 'alpen' ? 138 : 0), preview[2]]
  const sample = samples[biome]
  const target: Vec3 = [eye[0] - Math.sin(yaw) * 55, eye[1] + (biome === 'alpen' ? -4 : 2), eye[2] - Math.cos(yaw) * 55]
  const x = chunkOf(eye[0]), z = chunkOf(eye[2])
  return {
    island, lod: 'standard', detailDistance: 5,
    chunks: { x: [x - 4, x + 4], z: [z - 4, z + 4] },
    views: [
      { name: biome, eye, target, weatherTime: 46, graphics: { weatherQuality }, ...sample },
      { name: 'automatik', eye, target, weatherTime: 1946, time: sample.time, weather: null, graphics: { weatherQuality } },
    ],
  }
})
