export type AudioMaterial = 'grass' | 'earth' | 'mud' | 'gravel' | 'sand' | 'stone' | 'snow' |
  'wood' | 'metal' | 'ice' | 'water' | 'cloth'
export type WetFootstep = 'wet-grass' | 'wet-gravel' | 'wet-sand' | 'wet-stone' | 'slush' | 'puddle' | 'mud'

export interface BlockAudioProfile {
  readonly material: AudioMaterial
  readonly wet?: WetFootstep
  /** Fraction of the base sound retained at full wetness. */
  readonly wetBase?: number
  readonly absorbsShoreWater?: boolean
}

/** A block ID inherits the referenced block's complete sound profile. */
export type BlockAudio = BlockAudioProfile | number

export const blockAudioProfiles: Readonly<Record<AudioMaterial, BlockAudioProfile>> = {
  grass: { material: 'grass', wet: 'wet-grass' },
  earth: { material: 'earth', wet: 'mud', absorbsShoreWater: true },
  mud: { material: 'mud', wet: 'wet-grass', absorbsShoreWater: true },
  gravel: { material: 'gravel', wet: 'wet-gravel', absorbsShoreWater: true },
  sand: { material: 'sand', wet: 'wet-sand', absorbsShoreWater: true },
  stone: { material: 'stone', wet: 'wet-stone' },
  snow: { material: 'snow', wet: 'slush' },
  wood: { material: 'wood', wet: 'puddle', wetBase: .76 },
  metal: { material: 'metal', wet: 'wet-stone', wetBase: .78 },
  ice: { material: 'ice', wet: 'slush', wetBase: .53 },
  water: { material: 'water' },
  cloth: { material: 'cloth', wet: 'wet-grass', wetBase: .68 },
}
