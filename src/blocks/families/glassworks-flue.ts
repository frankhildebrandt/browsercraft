import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import { DecorativeBlock } from './decorative-block'

const flue: BoxParts = [
  [[.08, 0, .08], [.92, .19, .92]], [[.24, .19, .22], [.76, .5, .78]],
  [[.43, .5, .37], [.57, .81, .63]], [[.31, .78, .31], [.69, .93, .69]],
]

export function glassworksFlue(open: boolean) {
  return new DecorativeBlock(open ? Block.LitGlassworksFlue : Block.GlassworksFlue,
    open ? 'Offener Glutablass' : 'Glutablass', open ? '#f59753' : '#7f6550', {
      category: 'metal', shape: flue, pattern: open ? 'wardLight' : 'stormRivets',
      build: !open, drop: Block.GlassworksFlue,
      useReplacement: open ? undefined : Block.LitGlassworksFlue,
      useLinks: open ? undefined : [{ offset: [0, -2, 0], from: Block.SlagBrick, to: Block.Air }],
      light: open ? { kind: 'glow', color: 0xff8339, reach: 13, power: 14, height: .77,
        particles: { color: [2.7, .88, .23] }, distant: { color: [1, .42, .15], core: [2.8, 1.22, .34] } } : undefined,
      ingredients: open ? undefined : [[Block.SlagBrick, 2], [Item.CopperIngot, 2]],
    })
}
