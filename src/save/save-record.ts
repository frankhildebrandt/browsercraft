import { isCreativeItem } from '../world/blocks'
import { COAST_GENERATOR_VERSION, HEIGHT, GENERATOR_VERSION, REGISTRY_VERSION } from '../world/grid'
import { validPackedDelta } from '../world/world'
import { HOTBAR_SIZE, validSlots } from '../game/inventory'
import { validFires } from '../game/fire'
import type { Mode, SessionData } from '../game/session'
import { validOffshore } from '../game/offshore'

const FORMAT_VERSION = 1
export interface SaveRecord extends SessionData {
  format: number
  generator: number
  registry: number
  revision: number
  updated: number
}

export interface WorldEntry { id: string; name: string; seed: string; mode: Mode; updated: number; unsaved?: boolean }

export function makeRecord(data: SessionData, revision: number): SaveRecord {
  return { ...data, format: FORMAT_VERSION, generator: data.generator ?? GENERATOR_VERSION, registry: REGISTRY_VERSION,
    revision, updated: Date.now() }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') throw new Error('Dieser Spielstand ist beschädigt.')
  return value as Record<string, unknown>
}

const integer = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
const finite = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max

export function parseRecord(value: unknown, id: string): SaveRecord {
  const record = object(value)
  const supportedGenerator = record.generator === 1 || record.generator === COAST_GENERATOR_VERSION || record.generator === GENERATOR_VERSION
  if (record.format !== FORMAT_VERSION || !supportedGenerator || record.registry !== REGISTRY_VERSION) {
    throw new Error('Diese Version des Spielstands, Generators oder Materialkatalogs wird nicht unterstützt.')
  }
  const pose = object(record.pose)
  const xyz = pose.position
  const slots = record.inventory
  const bar = record.bar
  if (record.id !== id || typeof record.name !== 'string' || !record.name.trim() || record.name.length > 42 ||
      typeof record.seed !== 'string' || !record.seed.trim() || record.seed.length > 80 ||
      (record.mode !== 'free' && record.mode !== 'collect') ||
      !integer(record.revision, 1, Number.MAX_SAFE_INTEGER) || !finite(record.updated, 0, Number.MAX_SAFE_INTEGER) ||
      !finite(record.time, 0, 480) || !integer(record.tutorial, 0, 5) || !integer(record.selected, 0, HOTBAR_SIZE - 1) ||
      !Array.isArray(xyz) || xyz.length !== 3 || !finite(xyz[0], Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ||
      !finite(xyz[1], 0, HEIGHT) || !finite(xyz[2], Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ||
      (record.offshore !== undefined && !validOffshore(record.offshore)) ||
      (record.fires !== undefined && !validFires(record.fires)) ||
      !finite(pose.yaw, -7, 7) || !finite(pose.pitch, -1.55, 1.55) ||
      !validSlots(slots) ||
      !Array.isArray(bar) || bar.length !== HOTBAR_SIZE || !bar.every(id => integer(id, 0, 255) && isCreativeItem(id)) ||
      !(record.deltas instanceof Uint32Array) || !record.deltas.every(validPackedDelta)) {
    throw new Error('Dieser Spielstand ist beschädigt oder unvollständig.')
  }
  return value as SaveRecord
}

export function entryOf(key: IDBValidKey, value: unknown): WorldEntry {
  const record = (value ?? {}) as Partial<SaveRecord>
  return {
    id: String(key),
    name: typeof record.name === 'string' ? record.name.slice(0, 42) : 'Beschädigte Welt',
    seed: typeof record.seed === 'string' ? record.seed.slice(0, 80) : 'Unbekannt',
    mode: record.mode === 'collect' ? 'collect' : 'free',
    updated: typeof record.updated === 'number' && Number.isFinite(record.updated) ? record.updated : 0,
  }
}
