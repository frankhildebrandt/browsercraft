import { validFires } from '../src/game/fire'
import { validChests } from '../src/game/chest-storage'
import { validSlots } from '../src/game/inventory'
import { validOffshore } from '../src/game/offshore'
import { AVATARS, validCode, validIslandName, validPose } from '../src/multiplayer/protocol'
import type { Avatar, CharacterProgress, Island, RoomRecord } from '../src/multiplayer/protocol'
import { GENERATOR_VERSION, validSavedGenerator } from '../src/world/grid'
import { upgradedLayout } from '../src/world/island-layout-upgrade'
import { validChartCell } from '../src/world/sea-chart'
import { validWeatherOverride, validWeatherTime, validWindTravel } from '../src/world/weather'
import { validIslandRevision } from '../src/world/island-admin'
import { DAY_LENGTH, validSkyOverride } from '../src/world/night-sky'
import { deltaFitsIsland } from '../src/world/voxel-delta'
import { islandWidth, validSavedWidth } from '../src/world/island-size'
import { validSavedOutline } from '../src/world/island-outlines'
import { isCharacter } from './character-progress'
import { islandBiome, validIslandBiome } from '../src/world/biomes'
import { islandName } from './island-name'
import { SaveFiles } from './save-files'
import type { SaveObjects } from './save-files'

interface CharacterProfile { avatar: Avatar; code: string }

const accountKey = (key: string) => /^[a-f0-9]{64}$/.test(key)

function validPlayers(players: unknown) {
  return players !== null && typeof players === 'object' && !Array.isArray(players) &&
    Object.entries(players).every(([key, player]) =>
      accountKey(key) && player && validSlots(player.inventory) && validOffshore(player.offshore) &&
      (player.revision === undefined || (Number.isSafeInteger(player.revision) && player.revision > 0)))
}

function validPositions(positions: unknown) {
  return positions !== null && typeof positions === 'object' && !Array.isArray(positions) &&
    Object.entries(positions).every(([account, pose]) => accountKey(account) && validPose(pose))
}

export class RoomStore {
  private readonly files: SaveFiles
  private islands?: Map<string, Island>
  private readonly characters = new Map<string, CharacterProgress>()

  constructor(directory: string, objects?: SaveObjects) {
    this.files = new SaveFiles(directory, objects)
  }

  async open() {
    await this.files.open((key, body) => {
      if (key.startsWith('profiles/')) this.parseProfile(body)
      else this.parseRoom(key.slice(0, -5), body)
    })
    const upgrades: RoomRecord[] = []
    for (const file of this.files.keys()) {
      if (file.startsWith('profiles/')) continue
      const room = this.read(file.slice(0, -5))!
      if (room.generator === GENERATOR_VERSION) continue
      upgrades.push({ ...room, ...upgradedLayout(room), islandRevision: (room.islandRevision ?? 0) + 1,
        deltas: [], fires: [], chests: [], players: undefined, positions: undefined })
    }
    for (const room of upgrades) this.write(room)
    if (upgrades.length) await this.files.flush()
  }

  flush(signal?: AbortSignal) { return this.files.flush(signal) }

  has(code: string) { return this.files.has(this.roomKey(code)) }

  read(code: string): RoomRecord | undefined {
    const body = this.files.read(this.roomKey(code))
    if (body !== undefined) return this.parseRoom(code, body)
  }

  private parseRoom(code: string, body: string): RoomRecord {
    const saved = JSON.parse(body) as RoomRecord & { format: number }
    const width = saved && typeof saved.seed === 'string' ? islandWidth(saved.seed, saved.generator, saved.width) : 0
    if (!saved || saved.format !== 1 || saved.code !== code || typeof saved.seed !== 'string' ||
      saved.seed.length < 1 || saved.seed.length > 80 ||
      (saved.island !== undefined && !validIslandName(saved.island)) ||
      (saved.location !== undefined && (!saved.location || !validChartCell(saved.location.cell) ||
        (saved.location.position !== undefined && !validChartCell(saved.location.position)) ||
        (saved.location.parent !== undefined && (!validCode(saved.location.parent) || saved.location.parent === code)))) ||
      !validSavedGenerator(saved.generator) ||
      !validSavedWidth(saved.width, saved.generator) ||
      !validSavedOutline(saved.shape, saved.generator) ||
      (saved.biome !== undefined && !validIslandBiome(saved.biome)) ||
      !Number.isFinite(saved.time) || saved.time < 0 || saved.time >= DAY_LENGTH ||
      (saved.weatherTime !== undefined && !validWeatherTime(saved.weatherTime)) ||
      (saved.weatherOverride !== undefined && !validWeatherOverride(saved.weatherOverride)) ||
      (saved.skyOverride !== undefined && !validSkyOverride(saved.skyOverride)) ||
      (saved.islandRevision !== undefined && !validIslandRevision(saved.islandRevision)) ||
      (saved.owner !== undefined && (typeof saved.owner !== 'string' || !accountKey(saved.owner))) ||
      (saved.windTravel !== undefined && !validWindTravel(saved.windTravel)) ||
      !Array.isArray(saved.deltas) || !saved.deltas.every(delta => deltaFitsIsland(delta, width)) ||
      (saved.chests !== undefined && !validChests(saved.chests, saved.deltas, width)) ||
      !validFires(saved.fires, width) ||
      (saved.mode !== undefined && saved.mode !== 'free' && saved.mode !== 'collect') ||
      (saved.players !== undefined && (saved.mode !== 'collect' || !validPlayers(saved.players))) ||
      (saved.positions !== undefined && !validPositions(saved.positions))) {
      throw new Error('Der Raumspielstand ist beschädigt oder inkompatibel.')
    }
    return saved
  }

  write(record: RoomRecord) {
    this.files.write(this.roomKey(record.code), JSON.stringify({ ...record, format: 1 }))
    if (this.islands) this.index(this.islands, record)
  }

  list(): Island[] {
    this.openIndex()
    return [...this.islands!.values()]
  }

  character(account: string): CharacterProgress | undefined {
    this.openIndex()
    return this.characters.get(account)
  }

  profile(account: string): CharacterProfile | undefined {
    const body = this.files.read(this.profileKey(account))
    if (body !== undefined) return this.parseProfile(body)
  }

  private parseProfile(body: string): CharacterProfile {
    const saved = JSON.parse(body) as CharacterProfile | null
    if (!saved || !validCode(saved.code) || !AVATARS.some(avatar => avatar.id === saved.avatar)) {
      throw new Error('Das gespeicherte Charakterprofil ist beschädigt.')
    }
    return saved
  }

  rememberProfile(account: string, profile: CharacterProfile) {
    const previous = this.profile(account)
    if (previous?.avatar === profile.avatar && previous.code === profile.code) return
    this.files.write(this.profileKey(account), JSON.stringify(profile))
  }

  private profileKey(account: string) {
    if (!accountKey(account)) throw new Error('Ungültiges Charakterprofil.')
    return 'profiles/' + account + '.json'
  }

  private openIndex() {
    if (!this.islands) {
      const islands = new Map<string, Island>()
      for (const file of this.files.keys()) {
        const code = file.endsWith('.json') ? file.slice(0, -5) : ''
        if (!validCode(code)) continue
        try {
          const record = this.read(code)
          if (record) this.index(islands, record)
        } catch (error) { console.error('Inselspielstand konnte nicht gelesen werden.', code, error) }
      }
      this.islands = islands
    }
  }

  private index(islands: Map<string, Island>, record: RoomRecord) {
    islands.set(record.code, { code: record.code, name: islandName(record), mode: record.mode ?? 'free', count: 0,
      biome: record.biome ?? islandBiome(record.seed, record.generator),
      ...(record.location ? { location: record.location } : {}) })
    for (const [account, player] of Object.entries(record.players ?? {})) {
      if (isCharacter(player) && player.revision > (this.characters.get(account)?.revision ?? 0)) {
        this.characters.set(account, player)
      }
    }
  }

  private roomKey(code: string) {
    if (!validCode(code)) throw new Error('Ungültiger Raumcode.')
    return code + '.json'
  }
}
