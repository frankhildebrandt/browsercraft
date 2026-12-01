import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockUseLink } from '../block-type'
import { architectureDirections } from '../geometry'
import { DecorativeBlock } from './decorative-block'

const lens: BoxParts = [
  [[.09, 0, .09], [.91, .13, .91]], [[.32, .13, .32], [.68, .28, .68]],
  [[.23, .28, .23], [.77, .39, .77]], [[.15, .39, .15], [.85, .58, .85]],
  [[.23, .58, .23], [.77, .72, .77]], [[.32, .72, .32], [.68, .83, .68]],
  [[.42, .83, .42], [.58, .96, .58]],
]
const freeze: BlockUseLink[] = architectureDirections.map(([x, z]) => ({
  offset: [x, -1, z], from: Block.FilledIceMold, to: Block.Ice,
}))

/** Freeze the four ceramic molds together; releasing the lens leaves the harvest in place. */
export function rimeLens(lit: boolean) {
  return new DecorativeBlock(lit ? Block.LitRimeLens : Block.RimeLens,
    lit ? 'Leuchtende Reiflinse' : 'Reiflinse', lit ? '#9edde8' : '#437784', {
      category: 'light', shape: lens, pattern: lit ? 'rimePrism' : 'polished',
      build: false, drop: Item.Crystal, useReplacement: lit ? Block.RimeLens : Block.LitRimeLens,
      useLinks: lit ? undefined : freeze,
      useBlockedNotice: 'Stelle vier gefüllte Eisformen direkt um den Sockel der Reiflinse.',
      light: lit ? { kind: 'glow', color: 0x95ddeb, reach: 8, power: 6, height: .63,
        particles: { color: [.58, .82, .93], motion: 'mist' },
        distant: { color: [.55, .81, .95], core: [1.1, 1.65, 1.95] } } : undefined,
    })
}
