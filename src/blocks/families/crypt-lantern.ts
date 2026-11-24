import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { LightEmission } from '../light'
import { DecorativeBlock } from './decorative-block'

const lantern: BoxParts = [
  [[.13, 0, .13], [.87, .16, .87]], [[.27, .16, .27], [.73, .7, .73]],
  [[.18, .66, .18], [.82, .79, .82]], [[.36, .79, .36], [.64, .95, .64]],
]

const light: LightEmission = {
  kind: 'glow', color: 0x95e8db, reach: 12, power: 13, height: .47, tintSurface: true,
  particles: { color: [.71, 1.96, 1.59], motion: 'mist' }, distant: { color: [.49, 1, .86], core: [1.02, 2.5, 2.11] },
}

/** Keep the installed lantern and its item identity through both light states. */
export function cryptLantern(lit: boolean) {
  return new DecorativeBlock(lit ? Block.LitCryptLantern : Block.CryptLantern,
    lit ? 'Erleuchtete Grablaterne' : 'Grablaterne', lit ? '#95e8db' : '#6c8c8c', {
      category: 'light', pattern: lit ? 'lens' : 'stormRivets', shape: lantern,
      build: !lit, drop: Block.CryptLantern, useReplacement: lit ? Block.CryptLantern : Block.LitCryptLantern,
      light: lit ? light : undefined,
      ingredients: lit ? undefined : [[Block.CryptMasonry, 1], [Item.Glass, 1], [Item.SilverIngot, 1]],
    })
}
