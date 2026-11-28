import type { IslandBiome } from '../../world/biomes'

export const soundtrackSlots = { dawn: '01', arrival: '02', return: '03', achievement: '04', weather: '05', night: '06' } as const
export type SoundtrackCue = keyof typeof soundtrackSlots

interface Catalog { tracks: { id: string }[] }

const cuePauseMs = 90_000

/** Play a single biome cue and leave space before accepting another event. */
export class BiomeSoundtrack {
  private biome?: IslandBiome
  private loading?: AbortController
  private nextCueAt = 0
  private readonly base: URL

  constructor(private readonly media: HTMLAudioElement, api: URL, private readonly staticBase?: string) {
    this.base = staticBase ? new URL(staticBase.replace(/\/+$/, '') + '/', api) : api
    if (staticBase) media.crossOrigin = 'anonymous'
    media.preload = 'none'
    media.loop = false
    media.addEventListener('ended', this.finish)
    media.addEventListener('error', this.finish)
  }

  select(biome: IslandBiome, cue: SoundtrackCue) {
    if (biome !== this.biome) {
      this.pause()
      this.biome = biome
      this.nextCueAt = 0
    }
    if (this.loading || this.media.hasAttribute('src') || performance.now() < this.nextCueAt) return
    const request = this.loading = new AbortController()
    const catalog = this.staticBase ? `${biome}/catalog.json` : biome
    void fetch(new URL(catalog, this.base), { signal: request.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Soundtrack catalog unavailable')
        const entries = await response.json()
        return (this.staticBase ? entries : entries.tracks) as Catalog['tracks']
      })
      .then(tracks => {
        if (this.loading !== request) return
        const track = tracks.find(({ id }) => /^\d{2}-[a-f0-9]{16}$/.test(id) && id.startsWith(soundtrackSlots[cue] + '-'))
        if (!track) return this.finish()
        this.loading = undefined
        this.media.src = new URL(`${biome}/${track.id}.mp3`, this.base).href
        this.activate()
      })
      .catch(() => {
        if (this.loading === request) this.finish()
      })
  }

  pause() {
    this.loading?.abort()
    this.loading = undefined
    if (!this.media.hasAttribute('src')) return
    this.media.pause()
    this.media.removeAttribute('src')
    this.media.load()
  }

  activate() {
    if (!this.media.paused || !this.media.hasAttribute('src')) return
    const source = this.media.src
    void this.media.play().catch(() => {
      if (source === this.media.src) this.finish()
    })
  }

  private finish = () => {
    this.nextCueAt = performance.now() + cuePauseMs
    this.pause()
  }
}
