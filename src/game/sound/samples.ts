import { VariationPicker } from 'slop3.js/simulation/selection'
import type { AudioMaterial, WetFootstep } from '../../blocks/block-audio'
import { mediaUrl } from '../../update/version'

const surfaceClips = {
  grass: ['grass-a', 'grass-b'], earth: ['earth-a', 'earth-b'], mud: ['mud', 'mud-b'], gravel: ['gravel', 'gravel-dry-a', 'gravel-dry-b'],
  sand: ['sand-a', 'sand-b'], stone: ['stone-a', 'stone-b'], snow: ['snow-a', 'snow-b'],
  wood: ['wood-a', 'wood-b'], metal: ['metal', 'metal-b'], ice: ['ice-a', 'ice-b'],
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

export const creatureClips = {
  wolf: ['wolf-a', 'wolf-b'],
  boar: ['boar-a', 'boar-b'],
  bear: ['bear-a', 'bear-b'],
  giant: ['giant-a', 'giant-b'],
} as const
export type CreatureVoice = keyof typeof creatureClips
const calls = Object.values(creatureClips).flat()

const blockClips = {
  stone: { chip: 'strike', mine: 'break-stone', place: 'place-stone' },
  wood: { chip: 'chop', mine: 'break-wood', place: 'place-wood' },
  metal: { chip: 'metal-hit', mine: 'metal-hit', place: 'metal' },
} as const
const effects = ['thunder', 'thunder-far', 'latch', 'plunge', 'blade', 'impact', 'debris', 'draw-steel',
  'sail-open', 'sail-fold', 'bite-a', 'bite-b'] as const

export const sampleNames = [...new Set([
  ...Object.values(surfaceClips).flat(),
  ...Object.values(blockClips).flatMap(group => Object.values(group)),
  ...calls, ...effects, ...awardClips, ...Object.values(cues), ...ambientClips,
])]
export type Clip = typeof sampleNames[number]
export const preloadOrder = [...new Set<Clip>(['menu', ...surfaceClips.wood, ...surfaceClips.grass,
  'wind', 'surf', 'rain', 'impact', 'blade', 'strike', 'chop', ...calls, ...sampleNames])]
export const sampleUrl = (clip: Clip) => mediaUrl(`audio/${clip}.mp3`)

export class SampleSelection {
  private readonly picker = new VariationPicker<SoundSurface>(() => Math.random())

  block(material: AudioMaterial, event: 'chip' | 'mine' | 'place'): Clip {
    if (material === 'wood' || material === 'stone' || material === 'metal') return blockClips[material][event]
    return this.surface(material)
  }

  surface(material: SoundSurface): Clip {
    return this.picker.pick<Clip>(material, surfaceClips[material])
  }
}
