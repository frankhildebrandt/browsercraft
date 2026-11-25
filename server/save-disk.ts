import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { validCode } from '../src/multiplayer/protocol'
import type { CharacterProgress, RoomRecord } from '../src/multiplayer/protocol'

export function validSaveKey(key: string) {
  return (key.endsWith('.json') && validCode(key.slice(0, -5))) || /^(profiles|achievements)\/[a-f0-9]{64}\.json$/.test(key)
}

export type IslandIndexRecord = Pick<RoomRecord, 'code' | 'island' | 'mode' | 'seed' | 'generator' | 'biome' | 'location'>
export interface SaveDisk {
  keys(): Iterable<string>
  has(key: string): boolean
  read(key: string): string | undefined
  write(key: string, body: string, imported?: true): void
  pending(): [string, number][]
  pendingVersion(key: string): number | undefined
  uploaded(key: string, version: number, success: boolean): void
  index?(key: string): void
  rooms?(): IslandIndexRecord[]
  character?(account: string): CharacterProgress | undefined
}

function fileKeys(directory: string) {
  const keys = readdirSync(directory).filter(validSaveKey)
  for (const scope of ['profiles', 'achievements']) {
    const folder = join(directory, scope)
    if (!existsSync(folder)) continue
    for (const file of readdirSync(folder)) {
      const key = scope + '/' + file
      if (validSaveKey(key)) keys.push(key)
    }
  }
  return keys
}

export class LocalSaveDisk implements SaveDisk {
  private readonly pendingDirectory: string
  private readonly queue = new Map<string, number>()
  private sequence = 0
  private readonly stageWrites: boolean

  constructor(private readonly directory: string, remote: boolean) {
    this.pendingDirectory = join(directory, '.s3-pending')
    mkdirSync(directory, { recursive: true })
    this.stageWrites = remote || existsSync(this.pendingDirectory)
    if (this.stageWrites) {
      mkdirSync(this.pendingDirectory, { recursive: true, mode: 0o700 })
      for (const key of fileKeys(this.pendingDirectory)) this.queue.set(key, ++this.sequence)
    }
  }

  keys() { return new Set([...fileKeys(this.directory), ...this.queue.keys()]) }
  pending() { return [...this.queue.entries()] }
  pendingVersion(key: string) { return this.queue.get(key) }
  has(key: string) { return this.queue.has(key) || existsSync(join(this.directory, key)) }

  read(key: string) {
    if (this.has(key)) return readFileSync(join(this.queue.has(key) ? this.pendingDirectory : this.directory, key), 'utf8')
  }

  write(key: string, body: string, imported?: true) {
    const staged = this.stageWrites && !imported
    const file = join(staged ? this.pendingDirectory : this.directory, key)
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
    writeFileSync(file + '.tmp', body, { mode: 0o600, flush: true })
    renameSync(file + '.tmp', file)
    if (staged) this.queue.set(key, ++this.sequence)
  }

  uploaded(key: string, version: number, success: boolean) {
    if (this.queue.get(key) !== version) return
    if (success) {
      const destination = join(this.directory, key)
      mkdirSync(dirname(destination), { recursive: true, mode: 0o700 })
      renameSync(join(this.pendingDirectory, key), destination)
    }
    this.queue.delete(key)
    if (!success) this.queue.set(key, version)
  }
}
