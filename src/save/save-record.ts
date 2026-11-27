import { isCreativeItem } from '../items/catalog'
import { HEIGHT, GENERATOR_VERSION, MIN_Y, REGISTRY_VERSION, playableGenerator, validSavedGenerator } from '../world/grid'
import { deltaFitsIsland } from '../world/voxel-delta'
import { islandDimensions, validIslandWidth, validSavedSize } from '../world/island-size'
import { validSavedOutline } from '../world/island-outlines'
import { HOTBAR_SIZE, validSlots } from '../game/inventory'
import { validFires } from '../game/fire'
import type { Mode, SessionData } from '../game/session'
import { validOffshore } from '../game/offshore'
import { validSatiation } from '../game/food/satiation'
import { islandBiome, validIslandBiome } from '../world/biomes'
import { validWeatherOverride, validWeatherTime, validWindTravel } from '../world/weather'
import { DAY_LENGTH, validSkyOverride } from '../world/night-sky'
import { validEffectOverride } from '../world/island-effects'
import type { IslandBiome } from '../world/biomes'
import { validExpedition } from './expedition-record'
import type { ExpeditionRecord } from './expedition-record'
import { validSavedChests } from './saved-chests'
import type { GeneratedChestChecks } from './saved-chests'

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

interface SaveIdentity extends Pick<SaveRecord, 'id' | 'name' | 'seed' | 'mode' | 'generator' | 'expedition'> {
  record: Record<string, unknown>
}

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

/** Validate the data needed to identify an island independently of its editable state. */
export function readSaveIdentity(value: unknown, id: string): SaveIdentity {
  const record = object(value)
  const { generator, name, seed, mode, expedition } = record
  if (record.format !== FORMAT_VERSION || !validSavedGenerator(generator) || record.registry !== REGISTRY_VERSION) {
    throw new Error('Diese Version des Spielstands, Generators oder Materialkatalogs wird nicht unterstützt.')
  }
  if (record.id !== id || typeof name !== 'string' || !name.trim() || name.length > 42 ||
    typeof seed !== 'string' || !seed.trim() || seed.length > 80 || (mode !== 'free' && mode !== 'collect') ||
    (expedition !== undefined && !validExpedition(expedition, id, name, mode))) {
    throw new Error('Dieser Spielstand ist beschädigt oder unvollständig.')
  }
  return { record, id, name, seed, mode, generator, expedition }
}

export function parseRecord(value: unknown, id: string, allowObsolete = false, chestChecks?: GeneratedChestChecks): SaveRecord {
  const { record, generator, seed } = readSaveIdentity(value, id)
  if (!allowObsolete && !playableGenerator(generator)) {
    throw new Error('Diese Version des Spielstands, Generators oder Materialkatalogs wird nicht unterstützt.')
  }
  const pose = object(record.pose)
  const xyz = pose.position
  const slots = record.inventory
  const bar = record.bar
  const { width, depth } = islandDimensions(seed, generator, validIslandWidth(record.width) ? record.width : undefined,
    validIslandWidth(record.depth) ? record.depth : undefined)
  const saved = value as SaveRecord
  if (!validSavedSize(record.width, record.depth, generator) ||
      !validSavedOutline(record.shape, generator) ||
      (record.biome !== undefined && !validIslandBiome(record.biome)) ||
      !integer(record.revision, 1, Number.MAX_SAFE_INTEGER) || !finite(record.updated, 0, Number.MAX_SAFE_INTEGER) ||
      !finite(record.time, 0, DAY_LENGTH) || (record.weatherTime !== undefined && !validWeatherTime(record.weatherTime)) ||
      (record.weatherOverride !== undefined && !validWeatherOverride(record.weatherOverride)) ||
      (record.skyOverride !== undefined && !validSkyOverride(record.skyOverride)) ||
      (record.effectOverride !== undefined && !validEffectOverride(record.effectOverride)) ||
      (record.windTravel !== undefined && !validWindTravel(record.windTravel)) ||
      !integer(record.tutorial, 0, 5) || !integer(record.selected, 0, HOTBAR_SIZE - 1) ||
      !Array.isArray(xyz) || xyz.length !== 3 || !finite(xyz[0], Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ||
      !finite(xyz[1], MIN_Y, HEIGHT) || !finite(xyz[2], Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ||
      (record.offshore !== undefined && !validOffshore(record.offshore)) ||
      (record.satiation !== undefined && !validSatiation(record.satiation)) ||
      (record.fires !== undefined && !validFires(record.fires, width, depth)) ||
      !finite(pose.yaw, -7, 7) || !finite(pose.pitch, -1.55, 1.55) ||
      !validSlots(slots) ||
      !Array.isArray(bar) || bar.length !== HOTBAR_SIZE || !bar.every(id => integer(id, 0, 0xffff) && isCreativeItem(id)) ||
      (!(record.deltas instanceof Uint32Array) && !(record.deltas instanceof Float64Array)) ||
      !record.deltas.every(delta => deltaFitsIsland(delta, width, depth)) ||
      !validSavedChests(saved, { width, depth }, chestChecks)) {
    throw new Error('Dieser Spielstand ist beschädigt oder unvollständig.')
  }
  return saved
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
