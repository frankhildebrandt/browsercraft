import { sameCell } from '../../src/world/grid'
import type { Vec3 } from '../../src/world/grid'
import type { PatternId } from '../../src/world/weather'
import type { SkyPreset } from '../../src/world/night-sky'
import type { EffectId } from '../../src/world/island-effects'
import type { LodQuality } from '../../src/world/lod-quality'
import type { GraphicsSettings } from '../../src/render/graphics-quality'
import type { Avatar, Motion } from '../../src/multiplayer/protocol'
import { SceneParameters } from './parameters'
import { SceneWorld } from './scene-world'
import type { SceneArea, SceneIsland } from './scene-world'

/** A character placed in the scene like another player. */
export interface SceneFigure {
  avatar: Avatar
  position: Vec3
  yaw: number
  motion?: Motion
  offhandTorch?: number
}

export interface SceneView {
  name: string
  eye: Vec3
  target: Vec3
  time?: number
  weatherTime?: number
  metro?: true
  weather?: PatternId | null
  sky?: SkyPreset
  effect?: EffectId
  meshStage?: 'overview' | 'surface' | 'complete'
  previewRadius?: number
  graphics?: Partial<GraphicsSettings>
  /** Block or item held in the first-person hand, drawn like in the game. */
  hand?: number
  /** Character whose arms are drawn in the first-person view; defaults to Runa. */
  avatar?: Avatar
  /** Torch carried in the first-person off hand. */
  offhandTorch?: number
  /** Characters standing in the scene for this view. */
  figures?: SceneFigure[]
  /** Draw Wegmenschen as the painted hero figures. */
  heroFigures?: boolean
  /** Seconds the figures' motion clips advance with each drawn frame, to show a pose mid-stride. */
  motionStep?: number
}

type Measurements = Record<string, number | string | boolean>

export interface SceneRecipe {
  chunks: SceneArea
  island?: SceneIsland
  lod?: LodQuality
  detailDistance?: number
  views: SceneView[]
  expected?: Measurements
  build?(scene: SceneWorld): Measurements | void
}

/** Compile the same authored scene for a logic check or for a set of rendered views. */
export function defineScene(recipe: (parameters: SceneParameters) => SceneRecipe) {
  return (inputs: Record<string, string> = {}) => {
    const parameters = new SceneParameters(inputs)
    const { chunks, island, lod, detailDistance = 4, views, build, expected = {} } = recipe(parameters)
    const names = new Set<string>()
    for (const { name, eye, target } of views) {
      if (!/^[a-z0-9][a-z0-9_-]*$/i.test(name) || names.has(name)) throw new Error(`Ungültiger oder doppelter Ansichtsname „${name}“.`)
      if (![...eye, ...target].every(Number.isFinite) || sameCell(eye, target)) throw new Error(`Ungültige Kamera für „${name}“.`)
      names.add(name)
    }
    if (!views.length) throw new Error('Die Szene benötigt mindestens eine Kameraansicht.')
    const scene = new SceneWorld(chunks, island)
    const measurements = build?.(scene) ?? {}
    parameters.check()
    const differences = Object.entries(expected)
      .filter(([name, value]) => measurements[name] !== value)
      .map(([name, wanted]) => ({ name, expected: wanted, actual: measurements[name] ?? null }))
    const { world } = scene
    const report = {
      ground: island ? 'island' : 'flat', seed: world.seed, generator: world.terrain.version, chunks,
      ...(island && { width: world.width, depth: world.depth, biome: world.terrain.biome, shape: world.terrain.shape, lod, detailDistance }),
      parameters: parameters.values, ticks: scene.ticks, columns: world.columns.size, measurements, differences, views,
    }
    return { scene, views, report, lod, detailDistance }
  }
}

export type BuiltScene = ReturnType<ReturnType<typeof defineScene>>
