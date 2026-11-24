import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { LightEmission } from '../light'
import { DecorativeBlock } from './decorative-block'

const optics: BoxParts = [
  [[.14, 0, .14], [.86, .13, .86]], [[.36, .13, .36], [.64, .27, .64]],
  [[.17, .27, .17], [.83, .33, .83]], [[.22, .33, .22], [.78, .8, .78]],
  [[.17, .8, .17], [.83, .86, .83]], [[.32, .86, .32], [.68, .94, .68]],
]

const light: LightEmission = {
  kind: 'glow', color: 0xffbd64, reach: 25, power: 36, height: .6,
  particles: { color: [3.14, 1.7, .56] }, distant: { color: [1.3, .74, .26], core: [5, 3.2, 1.4] },
}

/** Keep the installed lens and its item identity through both switch states. */
export function coastLens(active: boolean) {
  return new DecorativeBlock(active ? Block.LitCoastLens : Block.CoastLens,
    active ? 'Küstenfeuer' : 'Küstenlinse', active ? '#ffc47b' : '#917657', {
      category: 'light', pattern: active ? 'lens' : 'signal', shape: optics,
      build: !active, useReplacement: active ? Block.CoastLens : Block.LitCoastLens, drop: Block.CoastLens,
      light: active ? light : undefined,
      ingredients: active ? undefined : [[Item.Glass, 4], [Block.CopperPanel, 2], [Item.Crystal, 1]],
    })
}
