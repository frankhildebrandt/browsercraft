import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { LightEmission } from '../light'
import { DecorativeBlock } from './decorative-block'

const shape: BoxParts = [
  [[.16, 0, .16], [.84, .18, .84]], [[.39, .16, .39], [.61, .33, .61]],
  [[.26, .31, .26], [.74, .72, .74]], [[.37, .69, .37], [.63, .83, .63]],
]
const glow: LightEmission = {
  kind: 'glow', color: 0x58e9db, reach: 14, power: 12, height: .62, particles: { color: [.43, 2.25, 2.03] },
  distant: { color: [.24, 1, .91], core: [.76, 2.55, 2.39] },
}

export function tidePrism(active: boolean) {
  const name = active ? 'Leuchtendes Gezeitenprisma' : 'Gezeitenprisma'
  return new DecorativeBlock(active ? Block.LitTidePrism : Block.TidePrism, name, active ? '#338e8d' : '#536b70', {
    category: 'light', pattern: active ? 'lens' : 'polished', shape, aquatic: true, build: !active,
    useReplacement: active ? Block.TidePrism : Block.LitTidePrism,
    drop: Block.TidePrism, light: active ? glow : undefined,
    ingredients: active ? undefined : [[Item.Glass, 2], [Item.BrinePearl, 1], [Block.CopperPanel, 1]],
  })
}
