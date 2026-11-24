import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { validCode } from '../src/multiplayer/protocol'

export interface SaveObjects {
  list(): Promise<string[]>
  read(key: string): Promise<string>
  write(key: string, body: string, signal?: AbortSignal): Promise<void>
}

function validKey(key: string) {
  return (key.endsWith('.json') && validCode(key.slice(0, -5))) || /^(profiles|achievements)\/[a-f0-9]{64}\.json$/.test(key)
}

function fileKeys(directory: string) {
  const keys = readdirSync(directory).filter(validKey)
  for (const scope of ['profiles', 'achievements']) {
    const folder = join(directory, scope)
    if (!existsSync(folder)) continue
    for (const file of readdirSync(folder)) {
      const key = scope + '/' + file
      if (validKey(key)) keys.push(key)
    }
  }
  return keys
}

export class SaveFiles {
  private readonly pendingDirectory: string
  private readonly pending = new Map<string, symbol>()
  private syncing?: Promise<void>
  private readonly stageWrites: boolean

  constructor(private readonly directory: string, private readonly objects?: SaveObjects) {
    this.pendingDirectory = join(directory, '.s3-pending')
    mkdirSync(directory, { recursive: true })
    this.stageWrites = Boolean(objects) || existsSync(this.pendingDirectory)
    if (this.stageWrites) {
      mkdirSync(this.pendingDirectory, { recursive: true, mode: 0o700 })
      for (const key of fileKeys(this.pendingDirectory)) this.pending.set(key, Symbol())
    }
  }

  async open(validate: (key: string, body: string) => void) {
    if (!this.objects) return
    const localOnly = new Set(fileKeys(this.directory))
    for (const key of new Set(await this.objects.list())) {
      if (!validKey(key)) continue
      localOnly.delete(key)
      if (this.pending.has(key)) continue
      const remote = await this.objects.read(key)
      validate(key, remote)
      const local = this.read(key)
      if (local !== undefined && local !== remote) {
        throw new Error(`Der lokale Spielstand und S3 unterscheiden sich: ${key}. Beide Kopien bleiben erhalten.`)
      }
      if (local === undefined) this.writeAt(this.directory, key, remote)
    }
    for (const key of localOnly) {
      if (this.pending.has(key)) continue
      const local = readFileSync(join(this.directory, key), 'utf8')
      validate(key, local)
      this.write(key, local)
    }
  }

  keys() { return new Set([...fileKeys(this.directory), ...this.pending.keys()]) }

  has(key: string) { return this.pending.has(key) || existsSync(join(this.directory, key)) }

  read(key: string) {
    if (this.has(key)) return readFileSync(join(this.pending.has(key) ? this.pendingDirectory : this.directory, key), 'utf8')
  }

  write(key: string, body: string) {
    this.writeAt(this.stageWrites ? this.pendingDirectory : this.directory, key, body)
    if (this.stageWrites) this.pending.set(key, Symbol())
  }

  flush(signal?: AbortSignal): Promise<void> {
    if (this.syncing) return this.syncing
    if (!this.objects || !this.pending.size) return Promise.resolve()
    this.syncing = this.upload(this.objects, signal).finally(() => { this.syncing = undefined })
    return this.syncing
  }

  private async upload(objects: SaveObjects, signal?: AbortSignal) {
    for (const [key, revision] of [...this.pending]) {
      if (this.pending.get(key) !== revision) continue
      signal?.throwIfAborted()
      const pending = join(this.pendingDirectory, key)
      const destination = join(this.directory, key)
      try {
        await objects.write(key, readFileSync(pending, 'utf8'), signal)
        if (this.pending.get(key) !== revision) continue
        mkdirSync(dirname(destination), { recursive: true, mode: 0o700 })
        renameSync(pending, destination)
        this.pending.delete(key)
      } catch (error) {
        if (this.pending.get(key) === revision) {
          this.pending.delete(key)
          this.pending.set(key, revision)
        }
        throw error
      }
    }
  }

  private writeAt(directory: string, key: string, body: string) {
    const file = join(directory, key)
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
    writeFileSync(file + '.tmp', body, { mode: 0o600, flush: true })
    renameSync(file + '.tmp', file)
  }
}
