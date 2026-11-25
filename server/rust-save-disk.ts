import { readSync, writeSync } from 'node:fs'
import type { CharacterProgress } from '../src/multiplayer/protocol'
import type { IslandIndexRecord, SaveDisk } from './save-disk'

type Request = { op: 'keys' | 'pending' | 'rooms' } | { op: 'character'; account: string } |
  { op: 'has' | 'read' | 'index' | 'pendingVersion'; key: string } |
  { op: 'write'; key: string; version: number; import: boolean } |
  { op: 'uploaded'; key: string; version: number; success: boolean }
interface Reply { found?: boolean; version?: number; error?: string }

/** Preserve the synchronous commit boundary used by the game rules. The descriptor is inherited from Rust. */
export class RustSaveDisk implements SaveDisk {
  private readonly versions = new Map<string, number>()

  constructor(private readonly fd: number) {
    if (!Number.isSafeInteger(fd) || fd < 3) throw new Error('Das Rust-Spielstand-IPC fehlt.')
  }

  keys() { return this.json<string[]>({ op: 'keys' }) }
  pending() { return this.json<[string, number][]>({ op: 'pending' }) }
  pendingVersion(key: string) { return this.json<number | null>({ op: 'pendingVersion', key }) ?? undefined }
  rooms() { return this.json<IslandIndexRecord[]>({ op: 'rooms' }) }
  has(key: string) { return this.json<boolean>({ op: 'has', key }) }
  index(key: string) { this.call({ op: 'index', key }) }
  uploaded(key: string, version: number, success: boolean) { this.call({ op: 'uploaded', key, version, success }) }
  character(account: string) { return this.json<CharacterProgress | null>({ op: 'character', account }) ?? undefined }

  read(key: string) {
    const [header, body] = this.call({ op: 'read', key })
    if (header.version !== undefined) this.versions.set(key, header.version)
    if (header.found) return body.toString('utf8')
  }

  write(key: string, body: string, imported?: true) {
    const request = { op: 'write', key, version: this.versions.get(key) ?? 0, import: Boolean(imported) } as const
    const [header] = this.call(request, Buffer.from(body))
    if (header.version === undefined) throw new Error('Rust hat den Spielstand nicht bestätigt.')
    this.versions.set(key, header.version)
  }

  private json<T>(request: Request): T { return JSON.parse(this.call(request)[1].toString('utf8')) }

  private call(request: Request, body?: Buffer): [Reply, Buffer] {
    const header = Buffer.from(JSON.stringify(request))
    const sizes = Buffer.allocUnsafe(8)
    sizes.writeUInt32BE(header.length)
    sizes.writeUInt32BE(body?.length ?? 0, 4)
    this.writeAll(sizes)
    this.writeAll(header)
    if (body) this.writeAll(body)
    this.readAll(sizes)
    const headerSize = sizes.readUInt32BE()
    if (!headerSize || headerSize > 4096) throw new Error('Ungültige Antwort vom Rust-Spielstands-IPC.')
    const reply: Reply = JSON.parse(this.readAll(Buffer.allocUnsafe(headerSize)).toString('utf8'))
    const data = this.readAll(Buffer.allocUnsafe(sizes.readUInt32BE(4)))
    if (reply.error) throw new Error(reply.error)
    return [reply, data]
  }

  private writeAll(buffer: Buffer) {
    for (let offset = 0; offset < buffer.length;) {
      const count = writeSync(this.fd, buffer, offset, buffer.length - offset)
      if (!count) throw new Error('Rust-Spielstands-IPC unterbrochen.')
      offset += count
    }
  }

  private readAll(buffer: Buffer) {
    for (let offset = 0; offset < buffer.length;) {
      const count = readSync(this.fd, buffer, offset, buffer.length - offset, null)
      if (!count) throw new Error('Rust-Spielstands-IPC beendet.')
      offset += count
    }
    return buffer
  }
}
