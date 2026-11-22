import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { validFires } from '../src/game/fire'
import { validSlots } from '../src/game/inventory'
import { validOffshore } from '../src/game/offshore'
import { validCode, validIslandName } from '../src/multiplayer/protocol'
import type { Island, RoomRecord } from '../src/multiplayer/protocol'
import { COAST_GENERATOR_VERSION, GENERATOR_VERSION } from '../src/world/grid'
import { validPackedDelta } from '../src/world/world'
import { islandName } from './island-name'

function validPlayers(players: unknown) {
  return players !== null && typeof players === 'object' && !Array.isArray(players) &&
    Object.entries(players).every(([key, player]) =>
      /^[a-f0-9]{64}$/.test(key) && player && validSlots(player.inventory) && validOffshore(player.offshore))
}

export class RoomStore {
  private islands?: Map<string, Island>

  constructor(private readonly directory: string) {
    mkdirSync(directory, { recursive: true })
  }

  has(code: string) { return existsSync(this.path(code)) }

  read(code: string): RoomRecord | undefined {
    if (!this.has(code)) return
    const saved = JSON.parse(readFileSync(this.path(code), 'utf8')) as RoomRecord & { format: number }
    if (!saved || saved.format !== 1 || saved.code !== code || typeof saved.seed !== 'string' ||
      saved.seed.length < 1 || saved.seed.length > 80 ||
      (saved.island !== undefined && !validIslandName(saved.island)) ||
      ![COAST_GENERATOR_VERSION, GENERATOR_VERSION].includes(saved.generator) ||
      !Number.isFinite(saved.time) || saved.time < 0 || saved.time >= 480 ||
      !Array.isArray(saved.deltas) || !saved.deltas.every(delta =>
        Number.isInteger(delta) && delta >= 0 && delta <= 0xffffffff && validPackedDelta(delta)) ||
      !validFires(saved.fires) ||
      (saved.mode !== undefined && saved.mode !== 'free' && saved.mode !== 'collect') ||
      (saved.players !== undefined && (saved.mode !== 'collect' || !validPlayers(saved.players)))) {
      throw new Error('Der Raumspielstand ist beschädigt oder inkompatibel.')
    }
    return saved
  }

  write(record: RoomRecord) {
    const file = this.path(record.code)
    writeFileSync(file + '.tmp', JSON.stringify({ ...record, format: 1 }), { mode: 0o600 })
    renameSync(file + '.tmp', file)
    this.islands?.set(record.code, this.describe(record))
  }

  list(): Island[] {
    if (!this.islands) {
      const islands = new Map<string, Island>()
      for (const file of readdirSync(this.directory)) {
        const code = file.endsWith('.json') ? file.slice(0, -5) : ''
        if (!validCode(code)) continue
        try {
          const record = this.read(code)
          if (record) islands.set(code, this.describe(record))
        } catch (error) { console.error('Inselspielstand konnte nicht gelesen werden.', code, error) }
      }
      this.islands = islands
    }
    return [...this.islands.values()]
  }

  private describe(record: RoomRecord): Island {
    return { code: record.code, name: islandName(record), mode: record.mode ?? 'free', count: 0 }
  }

  private path(code: string) {
    if (!validCode(code)) throw new Error('Ungültiger Raumcode.')
    return join(this.directory, code + '.json')
  }
}
