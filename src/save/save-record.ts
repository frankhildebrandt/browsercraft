import { isCreativeItem } from '../items/catalog'
import { HEIGHT, GENERATOR_VERSION, MIN_Y, REGISTRY_VERSION, validSavedGenerator } from '../world/grid'
import { deltaFitsIsland } from '../world/voxel-delta'
import { islandWidth, validIslandWidth, validSavedWidth } from '../world/island-size'
import { validSavedOutline } from '../world/island-outlines'
import { HOTBAR_SIZE, validSlots } from '../game/inventory'
import { validFires } from '../game/fire'
import { validChests } from '../game/chest-storage'
import type { Mode, SessionData } from '../game/session'
import { validOffshore } from '../game/offshore'
import { islandBiome, validIslandBiome } from '../world/biomes'
import { validWeatherOverride, validWeatherTime, validWindTravel } from '../world/weather'
import { DAY_LENGTH, validSkyOverride } from '../world/night-sky'
import type { IslandBiome } from '../world/biomes'
import { validExpedition } from './expedition-record'
import type { ExpeditionRecord } from './expedition-record'

const FORMAT_VERSION = 1
export interface SaveRecord extends SessionData {
  format: number
  generator: number
  registry: number
  revision: number
  updated: number
  expedition?: ExpeditionRecord
}

export interface WorldEntry { id: string; name: string; seed: string; mode: Mode; updated: number; biome?: IslandBiome; unsaved?: boolean }

export function makeRecord(data: SessionData, revision: number, expedition?: ExpeditionRecord): SaveRecord {
  return { ...data, format: FORMAT_VERSION, generator: data.generator ?? GENERATOR_VERSION, registry: REGISTRY_VERSION,
    revision, updated: Date.now(), expedition }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') throw new Error('Dieser Spielstand ist beschädigt.')
  return value as Record<string, unknown>
}

const integer = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const finite = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max

export function parseRecord(value: unknown, id: string, allowObsolete = false): SaveRecord {
  const record = object(value)
  const generator = record.generator
  if (record.format !== FORMAT_VERSION || !validSavedGenerator(generator) || (!allowObsolete && generator !== GENERATOR_VERSION) ||
    record.registry !== REGISTRY_VERSION) {
    throw new Error('Diese Version des Spielstands, Generators oder Materialkatalogs wird nicht unterstützt.')
  }
  const pose = object(record.pose)
  const xyz = pose.position
  const slots = record.inventory
  const bar = record.bar
  const width = islandWidth(typeof record.seed === 'string' ? record.seed : '', generator,
    validIslandWidth(record.width) ? record.width : undefined)
  if (record.id !== id || typeof record.name !== 'string' || !record.name.trim() || record.name.length > 42 ||
      typeof record.seed !== 'string' || !record.seed.trim() || record.seed.length > 80 ||
      !validSavedWidth(record.width, generator) ||
      !validSavedOutline(record.shape, generator) ||
      (record.biome !== undefined && !validIslandBiome(record.biome)) ||
      (record.mode !== 'free' && record.mode !== 'collect') ||
      (record.expedition !== undefined && !validExpedition(record.expedition, id, record.name, record.mode)) ||
      !integer(record.revision, 1, Number.MAX_SAFE_INTEGER) || !finite(record.updated, 0, Number.MAX_SAFE_INTEGER) ||
      !finite(record.time, 0, DAY_LENGTH) || (record.weatherTime !== undefined && !validWeatherTime(record.weatherTime)) ||
      (record.weatherOverride !== undefined && !validWeatherOverride(record.weatherOverride)) ||
      (record.skyOverride !== undefined && !validSkyOverride(record.skyOverride)) ||
      (record.windTravel !== undefined && !validWindTravel(record.windTravel)) ||
      !integer(record.tutorial, 0, 5) || !integer(record.selected, 0, HOTBAR_SIZE - 1) ||
      !Array.isArray(xyz) || xyz.length !== 3 || !finite(xyz[0], Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ||
      !finite(xyz[1], MIN_Y, HEIGHT) || !finite(xyz[2], Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ||
      (record.offshore !== undefined && !validOffshore(record.offshore)) ||
      (record.fires !== undefined && !validFires(record.fires, width)) ||
      !finite(pose.yaw, -7, 7) || !finite(pose.pitch, -1.55, 1.55) ||
      !validSlots(slots) ||
      !Array.isArray(bar) || bar.length !== HOTBAR_SIZE || !bar.every(id => integer(id, 0, 0xffff) && isCreativeItem(id)) ||
      (!(record.deltas instanceof Uint32Array) && !(record.deltas instanceof Float64Array)) ||
      !record.deltas.every(delta => deltaFitsIsland(delta, width)) ||
      (record.chests !== undefined && !validChests(record.chests, record.deltas, width))) {
    throw new Error('Dieser Spielstand ist beschädigt oder unvollständig.')
  }
  return value as SaveRecord
}

export function entryOf(key: IDBValidKey, value: unknown): WorldEntry {
  const record = (value ?? {}) as Partial<SaveRecord>
  return {
    id: String(key),
    name: (typeof record.expedition?.title === 'string' ? record.expedition.title :
      typeof record.name === 'string' ? record.name : 'Beschädigte Welt').slice(0, 42),
    seed: typeof record.seed === 'string' ? record.seed.slice(0, 80) : 'Unbekannt',
    mode: record.mode === 'collect' ? 'collect' : 'free',
    biome: validIslandBiome(record.biome) ? record.biome :
      typeof record.seed === 'string' && typeof record.generator === 'number' ? islandBiome(record.seed, record.generator) : undefined,
    updated: typeof record.updated === 'number' && Number.isFinite(record.updated) ? record.updated : 0,
  }
}
