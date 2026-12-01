import { Block, Item } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import type { BlockType } from '../block-type'
import type { LightEmission } from '../light'
import { DecorativeBlock } from './decorative-block'

export const resonancePitches = [0, 1, 2] as const
export type ResonancePitch = typeof resonancePitches[number]
const pitches = [
  { name: 'Tiefe Klangschale', tone: 196, ceramic: Block.BlueCeramic, color: '#839dce', light: 0x82bbec,
    glow: [.54, .76, 1] },
  { name: 'Mittlere Klangschale', tone: 261.63, ceramic: Block.CoralCeramic, color: '#c59459', light: 0xe9ae75,
    glow: [1, .69, .39] },
  { name: 'Hohe Klangschale', tone: 329.63, ceramic: Block.GreenCeramic, color: '#72ada3', light: 0x81e7ce,
    glow: [.47, 1, .77] },
] satisfies readonly { name: string; tone: number; ceramic: number; color: string; light: number; glow: Vec3 }[]

export function resonanceBowlId(pitch: ResonancePitch, tuned = false) {
  return Block.ResonanceBowl + pitch * 2 + Number(tuned)
}

/** Give each pitch a persistent tuning state and its own light and note. */
export class ResonanceBowl extends DecorativeBlock {
  constructor(private readonly pitch: ResonancePitch) {
    const { name, tone, ceramic, color } = pitches[pitch]
    super(resonanceBowlId(pitch), name, color, { category: 'ceramic', pattern: 'tideInlay',
      shape: [
        [[.18, 0, .18], [.82, .17, .82]], [[.27, .17, .27], [.73, .41, .73]], [[.1, .4, .1], [.9, .63, .9]],
        [[.1, .63, .1], [.19, .84, .9]], [[.81, .63, .1], [.9, .84, .9]],
        [[.19, .63, .1], [.81, .84, .19]], [[.19, .63, .81], [.81, .84, .9]],
      ],
      useReplacement: resonanceBowlId(pitch, true), useTone: { frequency: tone * .5, voice: 'bowl' },
      ingredients: [[ceramic, 3], [Item.Crystal, 1], [Block.TideLimestone, 1]],
    })
  }

  override get stateCount() { return 2 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const { tone, light: color, glow } = pitches[this.pitch]
    const [red, green, blue] = glow
    const light: LightEmission = { kind: 'glow', color, reach: 7, power: 8, height: .71,
      particles: { color: glow, motion: 'mist' }, distant: { color: glow, core: [red * 2, green * 2, blue * 2] } }
    return this.secondaryState(offset, { useTone: { frequency: tone, voice: 'bowl' }, useReplacement: this.id, light })
  }
}
