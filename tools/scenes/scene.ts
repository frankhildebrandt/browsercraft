import type { ScenePassage } from './passage-shot'
import { sameCell } from '../../src/world/grid'
import type { Vec3 } from '../../src/world/grid'
import type { PatternId } from '../../src/world/weather'
import type { SkyPreset } from '../../src/world/night-sky'
import type { EffectId } from '../../src/world/island-effects'
import type { LodQuality } from '../../src/world/lod-quality'
import type { GraphicsSettings } from '../../src/render/graphics-quality'
import type { GearSlot } from '../../src/characters/wardrobe'
import type { Avatar, Motion } from '../../src/multiplayer/protocol'
import type { CrossingView } from '../../src/game/voyage'
import type { Rest } from '../../src/game/rest'
import type { NpcFigure } from '../../src/game/npcs/npc-roster'
import type { CombatEvent } from '../../src/game/combat/combat-wire'
import type { MobFigure } from '../../src/game/combat/mob-roster'
import { SceneParameters } from './parameters'
import { SceneWorld } from './scene-world'
import type { SceneArea, SceneIsland } from './scene-world'

/** A character placed in the scene like another player. */
export interface SceneFigure {
  avatar: Avatar
  position: Vec3
  yaw: number
  motion?: Motion | 'Work'
  /** Seat or bed the figure rests on, as `restSpot` returns it. */
  rest?: Rest
  offhandTorch?: number
}

export interface SceneView {
  name: string
  eye: Vec3
  target: Vec3
  time?: number
  weatherTime?: number
  voyage?: CrossingView
  metro?: true
  cableways?: true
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
  /** Render these avatars with the character editor camera, optionally focused on one equipment slot. */
  editor?: true | GearSlot
  /** Seconds the figures' motion clips advance with each drawn frame, to show a pose mid-stride. */
  motionStep?: number
  /** Restart the actors for this view and advance their loaded clips by this many seconds. */
  poseTime?: number
  /** Progress of a bite from 0 to 1 when the held food is being eaten. */
  bite?: number
  /** Show this moment of a liner passage; its camera replaces `eye` and `target`. */
  passage?: ScenePassage
}

type Measurements = Record<string, number | string | boolean>

/** A burning charge drawn in a scene `remaining` seconds before it goes off. */
export interface SceneCharge { cell: Vec3; remaining: number }

/** NPC figures standing in a scene, and lines some of them say in speech bubbles. */
export interface SceneNpcs { figures: NpcFigure[]; speech?: { npc: number; text: string }[] }

/**
 * Mobs standing in a scene: the selected one gets its ring and health bar, and fight events such as a cast with its
 * announced area are shown as in the game. Players in events are named `figur-<index>` after the figures of a view.
 */
export interface SceneMobs { figures: MobFigure[]; selected?: number; events?: CombatEvent[] }

export interface SceneRecipe {
  chunks: SceneArea
  island?: SceneIsland
  lod?: LodQuality
  detailDistance?: number
  views: SceneView[]
  expected?: Measurements
  build?(scene: SceneWorld): Measurements | void
  /** NPCs to draw, placed once the scene world is built. */
  npcs?(scene: SceneWorld): SceneNpcs
  /** Burning charges to draw, placed once the scene world is built. */
  charges?(scene: SceneWorld): SceneCharge[]
  /** Mobs to draw, placed once the scene world is built. */
  mobs?(scene: SceneWorld): SceneMobs
}

/** Compile the same authored scene for a logic check or for a set of rendered views. */
export function defineScene(recipe: (parameters: SceneParameters) => SceneRecipe) {
  return (inputs: Record<string, string> = {}) => {
    const parameters = new SceneParameters(inputs)
    const { chunks, island, lod, detailDistance = 4, views, build, npcs, charges, mobs, expected = {} } = recipe(parameters)
    const names = new Set<string>()
    for (const { name, eye, target } of views) {
      if (!/^[a-z0-9][a-z0-9_-]*$/i.test(name) || names.has(name)) throw new Error(`Ungültiger oder doppelter Ansichtsname „${name}“.`)
      if (![...eye, ...target].every(Number.isFinite) || sameCell(eye, target)) throw new Error(`Ungültige Kamera für „${name}“.`)
      names.add(name)
    }
    if (!views.length) throw new Error('Die Szene benötigt mindestens eine Kameraansicht.')
    const scene = new SceneWorld(chunks, island)
    const measurements = build?.(scene) ?? {}
    const people = npcs?.(scene)
    const burning = charges?.(scene) ?? []
    const wildlife = mobs?.(scene)
    parameters.check()
    const differences = Object.entries(expected)
      .filter(([name, value]) => measurements[name] !== value)
      .map(([name, wanted]) => ({ name, expected: wanted, actual: measurements[name] ?? null }))
    const { world } = scene
    const report = {
      ground: island ? 'island' : 'flat', seed: world.seed, generator: world.terrain.version, chunks,
      ...(island && { width: world.width, depth: world.depth, biome: world.terrain.worldBiome, shape: world.terrain.shape, lod, detailDistance }),
      parameters: parameters.values, ticks: scene.ticks, columns: world.columns.size, measurements, differences, views,
    }
    return { scene, views, report, lod, detailDistance, npcs: people, charges: burning, mobs: wildlife }
  }
}

export type BuiltScene = ReturnType<ReturnType<typeof defineScene>>
