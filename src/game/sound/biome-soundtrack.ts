import { CuePlayer } from 'slop3.js/audio/cues'
import type { IslandBiome } from '../../world/biomes'

export const soundtrackSlots = { dawn: '01', arrival: '02', return: '03', achievement: '04', weather: '05', night: '06' } as const
export type SoundtrackCue = keyof typeof soundtrackSlots

interface Catalog { tracks: { id: string }[] }

/** Resolve one biome-specific track from the local server or the static catalog. */
export class BiomeSoundtrack extends CuePlayer<IslandBiome, SoundtrackCue> {
  constructor(media: HTMLAudioElement, api: URL, staticBase?: string) {
    const base = staticBase ? new URL(staticBase.replace(/\/+$/, '') + '/', api) : api
    if (staticBase) media.crossOrigin = 'anonymous'
    super(media, async (biome, cue, signal) => {
      const catalog = staticBase ? `${biome}/catalog.json` : biome
      const response = await fetch(new URL(catalog, base), { signal })
      if (!response.ok) return
      const entries = await response.json()
      const tracks = (staticBase ? entries : entries.tracks) as Catalog['tracks']
      const track = tracks.find(({ id }) => /^\d{2}-[a-f0-9]{16}$/.test(id) && id.startsWith(soundtrackSlots[cue] + '-'))
      if (track) return new URL(`${biome}/${track.id}.mp3`, base).href
    }, 90_000)
  }
}
