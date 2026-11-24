import { MEDIA_PATH } from '../../update/version'
import { sampleUrl, type Clip } from './samples'

const CACHE_PREFIX = 'wuerfelwild-audio:'

/** Keep compressed, versioned sound files across page loads. */
export class SampleFiles {
  private cache?: Promise<Cache | undefined>

  constructor(private readonly version = MEDIA_PATH) {}

  async read(clip: Clip): Promise<ArrayBuffer | undefined> {
    const url = sampleUrl(clip)
    const cache = await (this.cache ??= this.open())
    const cached = await cache?.match(url).catch(() => undefined)
    if (cached) {
      const bytes = await cached.arrayBuffer().catch(() => undefined)
      if (bytes?.byteLength) return bytes
    }
    const response = await fetch(url, { cache: this.version ? 'force-cache' : 'default' })
    if (!response.ok || response.headers.get('content-type')?.startsWith('text/html')) return
    if (cache) void cache.put(url, response.clone()).catch(() => undefined)
    const bytes = await response.arrayBuffer()
    return bytes.byteLength ? bytes : undefined
  }

  private async open() {
    try {
      if (!this.version || !globalThis.caches) return
      const name = CACHE_PREFIX + this.version
      const cache = await caches.open(name)
      void this.evictOld().catch(() => undefined)
      return cache
    } catch { return undefined }
  }

  private async evictOld() {
    const versions = (await caches.keys()).filter(name => name.startsWith(CACHE_PREFIX))
    await Promise.all(versions.slice(0, -2).map(name => caches.delete(name)))
  }
}
