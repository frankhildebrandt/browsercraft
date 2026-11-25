import { LocalSaveDisk, validSaveKey } from './save-disk'
import type { SaveDisk } from './save-disk'

export interface SaveObjects {
  list(): Promise<string[]>
  read(key: string): Promise<string>
  write(key: string, body: string, signal?: AbortSignal): Promise<void>
}

export class SaveFiles {
  readonly disk: SaveDisk
  private syncing?: Promise<void>

  constructor(directory: string, private readonly objects?: SaveObjects, disk?: SaveDisk) {
    this.disk = disk ?? new LocalSaveDisk(directory, Boolean(objects))
  }

  async open(validate: (key: string, body: string) => void) {
    if (!this.objects) return
    const localOnly = new Set(this.disk.keys())
    for (const key of new Set(await this.objects.list())) {
      if (!validSaveKey(key)) continue
      localOnly.delete(key)
      if (this.disk.pendingVersion(key) !== undefined) continue
      const remote = await this.objects.read(key)
      validate(key, remote)
      const local = this.read(key)
      if (local !== undefined && local !== remote) {
        throw new Error(`Der lokale Spielstand und S3 unterscheiden sich: ${key}. Beide Kopien bleiben erhalten.`)
      }
      if (local === undefined) this.disk.write(key, remote, true)
    }
    for (const key of localOnly) {
      if (this.disk.pendingVersion(key) !== undefined) continue
      const local = this.read(key)!
      validate(key, local)
      this.write(key, local)
    }
  }

  keys() { return this.disk.keys() }
  has(key: string) { return this.disk.has(key) }
  read(key: string) { return this.disk.read(key) }
  write(key: string, body: string) { this.disk.write(key, body) }

  flush(signal?: AbortSignal): Promise<void> {
    if (this.syncing) return this.syncing
    if (!this.objects) return Promise.resolve()
    const pending = this.disk.pending()
    if (!pending.length) return Promise.resolve()
    this.syncing = this.upload(this.objects, pending, signal).finally(() => { this.syncing = undefined })
    return this.syncing
  }

  private async upload(objects: SaveObjects, pending: [string, number][], signal?: AbortSignal) {
    for (const [key, version] of pending) {
      if (this.disk.pendingVersion(key) !== version) continue
      signal?.throwIfAborted()
      try {
        await objects.write(key, this.read(key)!, signal)
        this.disk.uploaded(key, version, true)
      } catch (error) {
        this.disk.uploaded(key, version, false)
        throw error
      }
    }
  }
}
