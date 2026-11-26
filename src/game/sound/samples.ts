import type { AudioMaterial, WetFootstep } from '../../blocks/block-audio'
import { mediaUrl } from '../../update/version'

const surfaceClips = {
  grass: ['grass-a', 'grass-b'], earth: ['earth-a', 'earth-b'], mud: ['mud'], gravel: ['gravel', 'gravel-dry-a', 'gravel-dry-b'],
  sand: ['sand-a', 'sand-b'], stone: ['stone-a', 'stone-b'], snow: ['snow-a', 'snow-b'],
  wood: ['wood-a', 'wood-b'], metal: ['metal', 'latch'], ice: ['ice-a', 'ice-b'],
  water: ['splash-a', 'splash-b'], cloth: ['cloth-a', 'cloth-b'],
  'wet-grass': ['wet-grass-a', 'wet-grass-b'], 'wet-gravel': ['wet-gravel-a', 'wet-gravel-b'],
  'wet-sand': ['wet-sand-a', 'wet-sand-b'], 'wet-stone': ['wet-stone-a', 'wet-stone-b'],
  slush: ['slush-a', 'slush-b'], puddle: ['puddle-a', 'puddle-b'],
} as const satisfies Record<AudioMaterial | WetFootstep, readonly string[]>
export type SoundSurface = keyof typeof surfaceClips
export const ambientClips = ['rain', 'rain-light', 'rain-heavy', 'rain-roof', 'hail', 'leaves', 'chimes', 'wind', 'surf', 'cave',
  'fire'] as const
export type AmbientClip = typeof ambientClips[number]
export const awardClips = ['award-bronze', 'award-silver', 'award-gold'] as const
export const cues = { ui: 'menu', craft: 'craft', pickup: 'pickup', fire: 'ignite', open: 'door-open', close: 'door-close' } as const
export type Cue = keyof typeof cues | 'mine' | 'place'

export type Clip = typeof surfaceClips[SoundSurface][number] | AmbientClip | typeof awardClips[number] |
  typeof cues[keyof typeof cues] | 'chop' | 'strike' | 'thunder' | 'thunder-far' | 'latch'

export const sampleNames: readonly Clip[] = [...new Set<Clip>([...Object.values(surfaceClips).flat(), ...ambientClips,
  ...awardClips, ...Object.values(cues), 'chop', 'strike', 'thunder', 'thunder-far'])]
export const preloadOrder = [...new Set<Clip>(['menu', ...surfaceClips.wood, ...surfaceClips.grass,
  'wind', 'surf', 'rain', ...sampleNames])]
export const sampleUrl = (clip: Clip) => mediaUrl(`audio/${clip}.mp3`)

export class SampleSelection {
  private readonly last = new Map<SoundSurface, number>()

  surface(material: SoundSurface): Clip {
    const options = surfaceClips[material]
    const previous = this.last.get(material)
    const next = options.length < 2 ? 0 : previous === undefined
      ? Math.floor(Math.random() * options.length)
      : (previous + 1 + Math.floor(Math.random() * (options.length - 1))) % options.length
    this.last.set(material, next)
    return options[next]
  }
}
