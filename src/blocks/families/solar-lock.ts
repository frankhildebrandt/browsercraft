import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import { DecorativeBlock } from './decorative-block'

const lens: BoxParts = [
  [[.07, .07, .07], [.93, .27, .93]], [[.25, .24, .25], [.75, .83, .75]],
  [[.17, .38, .17], [.83, .66, .83]], [[.37, .78, .37], [.63, .97, .63]],
]

export function solarLock(lit: boolean) {
  return new DecorativeBlock(lit ? Block.LitSolarLock : Block.SolarLock, lit ? 'Geöffnetes Sonnenlichtschloss' : 'Sonnenlichtschloss',
    lit ? '#ee92e8' : '#6d567d', {
      category: 'light', shape: lens, pattern: lit ? 'lens' : 'glaze', build: !lit, drop: Block.SolarLock,
      useReplacement: lit ? Block.SolarLock : Block.LitSolarLock,
      useLinks: [{ offset: [0, -2, 0], from: lit ? Block.Air : Block.SunstoneBrick, to: lit ? Block.SunstoneBrick : Block.Air }],
      light: lit ? { kind: 'glow', color: 0xf291d8, reach: 16, power: 20, height: .52,
        particles: { color: [2.9, 1.08, 2.36] }, distant: { color: [1, .47, .86], core: [2.93, 1.53, 2.37] } } : undefined,
      ingredients: lit ? undefined : [[Item.Sunprism, 1], [Block.SunstoneBrick, 2], [Item.Glass, 2]],
    })
}
