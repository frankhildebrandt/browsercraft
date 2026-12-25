import { VariationPicker } from 'slop3.js/simulation/selection'
import type { AudioMaterial, WetFootstep } from '../../blocks/block-audio'
import { mediaUrl } from '../../update/version'

export type SoundSurface = AudioMaterial | WetFootstep
export const stepLevels = { grass: .43, earth: .49, mud: .45, gravel: .4, sand: .43, stone: .49, snow: .38, wood: .55,
  metal: .44, ice: .42, water: .58, cloth: .38, 'wet-grass': .42, 'wet-gravel': .4, 'wet-sand': .43,
  'wet-stone': .47, slush: .39, puddle: .42 } satisfies Record<SoundSurface, number>

const steps = (surface: SoundSurface) => [`step-${surface}-a`, `step-${surface}-b`, `step-${surface}-c`, `step-${surface}-d`] as const
const stepClips = (Object.keys(stepLevels) as SoundSurface[]).flatMap(steps)

const blockTextures = {
  grass: ['grass-a', 'grass-b'], earth: ['earth-a', 'earth-b'], mud: ['mud', 'mud-b'], gravel: ['gravel', 'gravel-dry-a', 'gravel-dry-b'],
  sand: ['sand-a', 'sand-b'], snow: ['snow-a', 'snow-b'], ice: ['ice-a', 'ice-b'],
  water: ['splash-a', 'splash-b'], cloth: ['cloth-a', 'cloth-b'],
} as const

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
const effects = ['wood-b', 'puddle-a', 'thunder', 'thunder-far', 'latch', 'plunge', 'blade', 'impact', 'debris', 'draw-steel',
  'sail-open', 'sail-fold', 'bite-a', 'bite-b'] as const

export const sampleNames = [...new Set([
  ...stepClips, ...Object.values(blockTextures).flat(),
  ...Object.values(blockClips).flatMap(group => Object.values(group)),
  ...calls, ...effects, ...awardClips, ...Object.values(cues), ...ambientClips,
])]
export type Clip = typeof sampleNames[number]
export const preloadOrder = [...new Set<Clip>(['menu', ...steps('wood'), ...steps('grass'),
  'wind', 'surf', 'rain', 'impact', 'blade', 'strike', 'chop', ...calls, ...sampleNames])]
export const sampleUrl = (clip: Clip) => mediaUrl(`audio/${clip}.mp3`)

export class SampleSelection {
  private readonly picker = new VariationPicker<AudioMaterial>()
  private readonly recent = new Map<SoundSurface, Clip[]>()

  block(material: AudioMaterial, event: 'chip' | 'mine' | 'place'): Clip {
    if (material === 'wood' || material === 'stone' || material === 'metal') return blockClips[material][event]
    return this.picker.pick<Clip>(material, blockTextures[material])
  }

  /** Keep the last two contacts out of the draw, even across a brief change of ground. */
  surface(material: SoundSurface): Clip {
    const recent = this.recent.get(material) ?? []
    const choices = steps(material).filter(clip => !recent.includes(clip))
    const clip = choices[Math.floor(Math.random() * choices.length)]
    this.recent.set(material, [clip, ...recent.slice(0, 1)])
    return clip
  }
}
