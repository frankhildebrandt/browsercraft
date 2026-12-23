/** Bounds a damaged manifest. The game itself ships about 140 files. */
const MAX_FILES = 1024

export interface ClientRelease {
  version: string
  protocol: number
  files: string[]
}

export function parseRelease(value: unknown): ClientRelease | undefined {
  if (!value || typeof value !== 'object') return
  const { version, protocol, files } = value as Partial<ClientRelease>
  if (typeof version !== 'string' || !/^[a-f0-9-]{36}$/.test(version) || typeof protocol !== 'number' ||
    !Number.isSafeInteger(protocol) || protocol < 1 ||
    !Array.isArray(files) || !files.length || files.length > MAX_FILES || !files.every(file =>
      typeof file === 'string' && /^assets\/[\w./-]+$/.test(file) && !file.split('/').some(part => part === '..' || part === '.'))) return
  return { version, protocol, files }
}

/** Prepare a new build without changing the scripts or assets in use by this tab. */
export class ClientUpdates {
  private checking = false
  private current?: ClientRelease

  constructor(private readonly running: string, private readonly change: (release?: ClientRelease) => void) {}

  get available() { return this.current }

  start() {
    if (!this.running) return
    void this.check()
    window.setInterval(() => void this.check(), 12000)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void this.check() })
  }

  async check() {
    if (!this.running || this.checking) return
    this.checking = true
    const abort = new AbortController()
    const timeout = window.setTimeout(() => abort.abort(), 25000)
    try {
      const base = document.baseURI
      const response = await fetch(new URL('client-release.json', base), { cache: 'no-store', signal: abort.signal })
      if (!response.ok) return
      const release = parseRelease(await response.json())
      if (!release || release.version === this.current?.version) return
      if (this.current) {
        this.current = undefined
        this.change()
      }
      if (release.version === this.running) return
      for (let index = 0; index < release.files.length; index += 3) {
        await Promise.all(release.files.slice(index, index + 3).map(async file => {
          const asset = await fetch(new URL(file, base), { cache: 'force-cache', signal: abort.signal })
          if (!asset.ok) throw new Error('Der Client-Build ist noch nicht vollständig.')
          await asset.arrayBuffer()
        }))
      }
      this.current = release
      this.change(release)
    } catch {
      abort.abort()
    } finally {
      clearTimeout(timeout)
      this.checking = false
    }
  }
}
