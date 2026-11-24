import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import { DecorativeBlock } from './decorative-block'

const handle: BoxParts = [
  [[.09, 0, .08], [.91, .2, .92]], [[.23, .2, .21], [.77, .49, .79]],
  [[.4, .49, .38], [.6, .87, .62]], [[.23, .7, .35], [.77, .86, .65]],
]

/** Open the matching dry gate two blocks below the control to admit water into a flume. */
export function salternValve(open: boolean) {
  return new DecorativeBlock(open ? Block.OpenSalternValve : Block.SalternValve,
    open ? 'Geöffneter Soleverteiler' : 'Soleverteiler', open ? '#67c5b5' : '#826b4e', {
      category: 'metal', pattern: open ? 'lens' : 'stormRivets', shape: handle, build: !open, drop: Block.SalternValve,
      useReplacement: open ? undefined : Block.OpenSalternValve,
      useLinks: open ? undefined : [{ offset: [0, -2, 0], from: Block.WindAshlar, to: Block.Air }],
      light: open ? { kind: 'glow', color: 0x72cddb, reach: 9, power: 7, height: .65,
        distant: { color: [.42, .89, .97], core: [1.4, 2.1, 2.3] } } : undefined,
      ingredients: open ? undefined : [[Block.WindAshlar, 1], [Block.OxidizedCopper, 1], [Item.Glass, 1]],
    })
}
