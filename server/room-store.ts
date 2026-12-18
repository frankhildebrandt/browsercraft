import { createHash } from 'node:crypto'
import { validAvatar } from '../src/characters/appearance'
import { validCode } from '../src/multiplayer/protocol'
import type { Avatar, CharacterProgress, Island, RoomRecord } from '../src/multiplayer/protocol'
import { playableGenerator } from '../src/world/grid'
import { isCharacter } from './character-progress'
import { islandBiome } from '../src/world/biomes'
import { islandName } from './island-name'
import { accountKey, decodeRoom, resetRoom, roomForIndex } from './room-record'
import type { IslandIndexRecord, SaveDisk } from './save-disk'
import { SaveFiles } from './save-files'
import type { SaveObjects } from './save-files'
import { journalRevision, readAccountJournal, writeAccountJournal, type AccountJournal } from './account-journal'
import { GeneratedChestChecks } from '../src/save/saved-chests'

interface CharacterProfile { avatar: Avatar; code: string }

export class RoomStore {
  private readonly files: SaveFiles
  private islands?: Map<string, Island>
  private readonly characters = new Map<string, CharacterProgress>()
  private readonly recovered = new Set<string>()
  private readonly repaired = new Set<string>()
  private readonly journals = new Map<string, { journal: AccountJournal; saved: number }>()
  private readonly validatedRooms = new Map<string, string>()
  private readonly chestChecks = new GeneratedChestChecks()

  constructor(directory: string, objects?: SaveObjects, disk?: SaveDisk) {
    this.files = new SaveFiles(directory, objects, disk)
  }

  async open({ deferTerrain = false } = {}) {
    await this.files.open((key, body) => {
      if (key.startsWith('profiles/')) this.parseProfile(body)
      else if (key.startsWith('achievements/')) JSON.parse(body)
      else this.decode(key.slice(0, -5), body)
    })
    if (deferTerrain) this.islands = new Map()
    let upgraded = false
    for (const file of this.files.keys()) {
      if (file.includes('/')) continue
      const code = file.slice(0, -5)
      const body = this.files.read(file)!
      if (deferTerrain && this.islands) {
        const record = roomForIndex(code, body)
        if (record) {
          this.index(this.islands, record)
          continue
        }
      }
      const saved = this.decode(code, body)
      if (saved.recovered) {
        this.saveRecovery(saved.record)
        upgraded = true
      } else if (!playableGenerator(saved.record.generator)) {
        this.write(resetRoom(saved.record, false))
        upgraded = true
      } else this.files.disk.index?.(file)
    }
    if (upgraded) await this.files.flush()
  }

  flush(signal?: AbortSignal) { return this.files.flush(signal) }

  has(code: string) { return this.files.has(this.roomKey(code)) }

  read(code: string): RoomRecord | undefined {
    const body = this.files.read(this.roomKey(code))
    if (body === undefined) return
    const { record, recovered } = this.decode(code, body)
    if (recovered) this.saveRecovery(record)
    return record
  }

  wasRecovered(code: string) { return this.recovered.has(code) }

  /** Reuse validation only for identical bytes, including after S3 promotion. */
  private decode(code: string, body: string) {
    const digest = createHash('sha256').update(body).digest('hex')
    const decoded = decodeRoom(code, body, { verified: this.validatedRooms.get(code) === digest, chestChecks: this.chestChecks })
    if (decoded.repaired) this.reportRepair(code)
    else if (!decoded.recovered) this.validatedRooms.set(code, digest)
    return decoded
  }

  /** Log once per island that stray chest inventories were left out; the next checkpoint stores the repair. */
  private reportRepair(code: string) {
    if (this.repaired.has(code)) return
    this.repaired.add(code)
    console.warn(`Insel ${code}: Kisteninhalte ohne passende Kiste wurden beim Laden entfernt.`)
  }

  private saveRecovery(record: RoomRecord) {
    this.write(record)
    this.recovered.add(record.code)
    console.warn(`Insel ${record.code} wurde wegen eines beschädigten Spielstands neu erzeugt.`)
  }

  write(record: RoomRecord) {
    this.writeRecord(record, false)
  }

  /** Checkpoint a live Room whose edits and inventories have already been validated. */
  writeCheckpoint(record: RoomRecord) {
    this.writeRecord(record, true)
  }

  private writeRecord(record: RoomRecord, verified: boolean) {
    const body = JSON.stringify({ ...record, format: 1 })
    this.files.write(this.roomKey(record.code), body)
    if (verified) this.validatedRooms.set(record.code, createHash('sha256').update(body).digest('hex'))
    if (this.islands) this.index(this.islands, record)
  }

  list(): Island[] {
    this.openIndex()
    return [...this.islands!.values()]
  }

  character(account: string): CharacterProgress | undefined {
    if (this.files.disk.character) return this.files.disk.character(account)
    this.openIndex()
    return this.characters.get(account)
  }

  achievementProgress(account: string) { return this.journal(account).progress }

  /** The Taler wallet of an account, shared by every room the account visits. */
  wallet(account: string) { return this.journal(account).wallet }

  /** The quest logs of an account on every island it visits. */
  quests(account: string) { return this.journal(account).quests }

  private journal(account: string) {
    if (!accountKey(account)) throw new Error('Ungültiges Erfolgsjournal.')
    const current = this.journals.get(account)
    if (current) return current.journal
    const body = this.files.read(`achievements/${account}.json`)
    const journal = readAccountJournal(body === undefined ? undefined : JSON.parse(body))
    this.journals.set(account, { journal, saved: 0 })
    return journal
  }

  checkpointAchievements() {
    for (const [account, state] of this.journals) {
      const revision = journalRevision(state.journal)
      if (state.saved === revision) continue
      this.files.write(`achievements/${account}.json`, writeAccountJournal(state.journal))
      state.saved = revision
    }
  }

  profile(account: string): CharacterProfile | undefined {
    const body = this.files.read(this.profileKey(account))
    if (body !== undefined) return this.parseProfile(body)
  }

  private parseProfile(body: string): CharacterProfile {
    const saved = JSON.parse(body) as CharacterProfile | null
    if (!saved || !validCode(saved.code) || !validAvatar(saved.avatar)) {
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
      if (this.files.disk.rooms) {
        for (const record of this.files.disk.rooms()) this.index(islands, record)
        this.islands = islands
        return
      }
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

  private index(islands: Map<string, Island>, record: IslandIndexRecord & Pick<RoomRecord, 'players'>) {
    islands.set(record.code, { code: record.code, name: islandName(record), mode: record.mode ?? 'free', count: 0,
      biome: record.biome ?? islandBiome(record.seed, record.generator),
      ...(record.location ? { location: record.location } : {}) })
    if (this.files.disk.character) return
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
