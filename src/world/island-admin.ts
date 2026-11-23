import { validIslandBiome } from './biomes'
import type { IslandBiome } from './biomes'
import { validIslandWidth } from './island-size'
import type { IslandWidth } from './island-size'
import { validOutline } from './island-outlines'
import type { IslandOutline } from './island-outlines'
import { DAY_LENGTH, validSkyOverride } from './night-sky'
import type { SkyPreset } from './night-sky'
import { validWeatherOverride } from './weather'
import type { PatternId } from './weather'
import type { Pose } from '../game/player'
import type { Vec3 } from './grid'

export interface IslandLayout {
  seed: string
  biome: IslandBiome
  width: IslandWidth
  shape: IslandOutline
}

export const ISLAND_SEED_LIMIT = 80
export const validIslandSeed = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= ISLAND_SEED_LIMIT && Boolean(value.trim())

export type IslandAdminCommand =
  { type: 'island-time'; time: number } |
  { type: 'island-weather'; weather: PatternId | null } |
  { type: 'island-sky'; sky: SkyPreset | null } |
  { type: 'player-creative'; enabled: boolean } |
  ({ type: 'island-reset' } & IslandLayout)

export function validIslandAdmin(command: IslandAdminCommand) {
  if (command.type === 'island-time') return Number.isFinite(command.time) && command.time >= 0 && command.time < DAY_LENGTH
  if (command.type === 'island-weather') return validWeatherOverride(command.weather)
  if (command.type === 'island-sky') return validSkyOverride(command.sky)
  if (command.type === 'player-creative') return typeof command.enabled === 'boolean'
  return validIslandSeed(command.seed) && validIslandBiome(command.biome) && validIslandWidth(command.width) && validOutline(command.shape)
}

export const creativeStatus = (enabled: boolean) => enabled ? 'Creative für deinen Charakter aktiv.' : 'Dein Charakter ist wieder im Survival-Modus.'

export const validIslandRevision = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

/** Spread players across the protected central rows of the dock. */
export function dockArrival([x, y, z]: Vec3, index = 0): Pose {
  return { position: [x + [0, 1, -1, 2, -2][index % 5], y, z - Math.floor(index / 5)], yaw: 0, pitch: -.12 }
}
