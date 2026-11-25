import type { IslandBiome } from '../../world/biomes'

interface Catalog { tracks: { id: string }[] }

const catalogRetryMs = 60_000

/** Keep one seekable media stream and advance through the biome's shuffled catalog. */
export class BiomeSoundtrack {
  private biome?: IslandBiome
  private loading?: AbortController
  private remaining: string[] = []
  private last?: string
  private enabled = false
  private attemptedPlay = false
  private retryAfter = 0

  constructor(private readonly media: HTMLAudioElement, private readonly base: URL) {
    media.preload = 'none'
    media.addEventListener('ended', this.advance)
    media.addEventListener('error', this.advance)
  }

  select(biome: IslandBiome) {
    if (biome !== this.biome) {
      this.pause()
      this.clearSource()
      this.biome = biome
      this.last = undefined
      this.remaining = []
      this.retryAfter = 0
    }
    this.enabled = true
    if (this.media.hasAttribute('src')) this.play()
    else if (!this.loading && performance.now() >= this.retryAfter) this.advance()
  }

  pause() {
    if (!this.enabled) return
    this.enabled = false
    this.loading?.abort()
    this.loading = undefined
    this.attemptedPlay = false
    this.media.pause()
  }

  activate() {
    this.attemptedPlay = false
    this.play()
  }

  private clearSource() {
    if (!this.media.hasAttribute('src')) return
    this.media.removeAttribute('src')
    this.media.load()
  }

  private play() {
    if (!this.enabled || this.attemptedPlay || !this.media.paused || !this.media.hasAttribute('src')) return
    this.attemptedPlay = true
    void this.media.play().catch(() => undefined)
  }

  private advance = (event?: Event) => {
    if (!this.enabled || !this.biome || this.loading) return
    const next = this.remaining.shift()
    if (next) {
      this.last = next
      this.attemptedPlay = false
      this.media.src = new URL(`${this.biome}/${next}.mp3`, this.base).href
      this.play()
      return
    }
    this.clearSource()
    if (event?.type === 'error') this.retryAfter = performance.now() + catalogRetryMs
    else this.load(new URL(this.biome, this.base))
  }

  private load(catalog: URL) {
    const request = this.loading = new AbortController()
    void fetch(catalog, { signal: request.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Soundtrack catalog unavailable')
        return await response.json() as Catalog
      })
      .then(({ tracks }) => {
        if (this.loading !== request) return
        this.remaining = shuffle([...new Set(tracks.map(track => track.id).filter(id => /^\d{2}-[a-f0-9]{16}$/.test(id)))], this.last)
        this.loading = undefined
        if (this.remaining.length) this.advance()
        else this.retryAfter = performance.now() + catalogRetryMs
      })
      .catch(() => {
        if (this.loading !== request) return
        this.loading = undefined
        this.retryAfter = performance.now() + catalogRetryMs
      })
  }
}

function shuffle(tracks: string[], last?: string) {
  for (let i = tracks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const selected = tracks[j]
    tracks[j] = tracks[i]
    tracks[i] = selected
  }
  if (tracks.length > 1 && tracks[0] === last) tracks.push(tracks.shift()!)
  return tracks
}
