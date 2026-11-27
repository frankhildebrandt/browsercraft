import { validIslandBiome } from './biomes'
import type { IslandBiome } from './biomes'
import { validIslandSize } from './island-size'
import type { IslandWidth } from './island-size'
import { validOutline } from './island-outlines'
import type { IslandOutline } from './island-outlines'
import { DAY_LENGTH, timeForSky, validSkyOverride } from './night-sky'
import type { SkyPreset } from './night-sky'
import { validWeatherOverride } from './weather'
import type { PatternId } from './weather'
import { validEffectOverride } from './island-effects'
import type { EffectId } from './island-effects'
import type { Pose } from '../game/player'
import type { Vec3 } from './grid'

export interface IslandLayout {
  seed: string
  biome: IslandBiome
  width: IslandWidth
  depth?: IslandWidth
  shape: IslandOutline
}

export interface IslandEnvironment {
  time: number
  weatherOverride: PatternId | null
  skyOverride: SkyPreset | null
  effectOverride: EffectId | null
}

export interface IslandResetSettings extends IslandLayout {
  environment?: IslandEnvironment
}

export const ISLAND_SEED_LIMIT = 80
export const validIslandSeed = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= ISLAND_SEED_LIMIT && Boolean(value.trim())

export type AtmosphereCommand =
  { type: 'island-time'; time: number } |
  { type: 'island-weather'; weather: PatternId | null } |
  { type: 'island-sky'; sky: SkyPreset | null } |
  { type: 'island-effect'; effect: EffectId | null }

export type PlayerAdminCommand = { type: 'player-admin'; target: string; enabled: boolean } |
  { type: 'player-teleport'; target: string; direction: 'go' | 'bring' }

export type IslandAdminCommand =
  AtmosphereCommand |
  PlayerAdminCommand |
  { type: 'player-creative'; enabled: boolean } |
  { type: 'taler-grant' } |
  ({ type: 'island-reset' } & IslandResetSettings)

const validTime = (time: unknown): time is number => typeof time === 'number' && Number.isFinite(time) && time >= 0 && time < DAY_LENGTH

function validEnvironment(value: unknown) {
  if (!value || typeof value !== 'object') return false
  const { time, weatherOverride, skyOverride, effectOverride } = value as Partial<IslandEnvironment>
  return validTime(time) && validWeatherOverride(weatherOverride) && validSkyOverride(skyOverride) && validEffectOverride(effectOverride)
}

export function validIslandAdmin(command: IslandAdminCommand) {
  if (command.type === 'island-time') return validTime(command.time)
  if (command.type === 'island-weather') return validWeatherOverride(command.weather)
  if (command.type === 'island-sky') return validSkyOverride(command.sky)
  if (command.type === 'island-effect') return validEffectOverride(command.effect)
  if (command.type === 'player-creative') return typeof command.enabled === 'boolean'
  if (command.type === 'taler-grant') return true
  if (command.type === 'player-admin' || command.type === 'player-teleport') {
    return typeof command.target === 'string' && /^[\w-]{1,64}$/.test(command.target) &&
      (command.type === 'player-admin' ? typeof command.enabled === 'boolean' :
        command.direction === 'go' || command.direction === 'bring')
  }
  return validIslandSeed(command.seed) && validIslandBiome(command.biome) && validIslandSize(command.width, command.depth) && validOutline(command.shape) &&
    (command.environment === undefined || validEnvironment(command.environment))
}

export function isIslandAdminCommand<T extends { type: string }>(message: T): message is T & IslandAdminCommand {
  return message.type === 'island-time' || message.type === 'island-weather' || message.type === 'island-sky' ||
    message.type === 'island-effect' || message.type === 'island-reset' || message.type === 'player-creative' ||
    message.type === 'player-admin' || message.type === 'player-teleport' || message.type === 'taler-grant'
}

export function atmosphereEdit(command: AtmosphereCommand, time: number):
  [changes: Partial<IslandEnvironment>, message: string] {
  switch (command.type) {
    case 'island-time': return [{ time: command.time }, 'Tageszeit übernommen.']
    case 'island-weather': return [{ weatherOverride: command.weather }, 'Wetter übernommen.']
    case 'island-sky': return [{ time: timeForSky(time, command.sky), skyOverride: command.sky }, 'Himmel übernommen.']
    case 'island-effect': return [{ effectOverride: command.effect }, 'Umgebungseffekt übernommen.']
  }
}

export const creativeStatus = (enabled: boolean) => enabled ? 'Creative für deinen Charakter aktiv.' : 'Dein Charakter ist wieder im Survival-Modus.'

export const validIslandRevision = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

/** Spread players across the protected central rows of the dock. */
export function dockArrival([x, y, z]: Vec3, index = 0): Pose {
  return { position: [x + [0, 1, -1, 2, -2][index % 5], y, z - Math.floor(index / 5)], yaw: 0, pitch: -.12 }
}
