import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'
import type { LightEmission } from '../../../light'

export const bloomLight: LightEmission = {
  kind: 'bloom', color: 0x42ebcb, reach: 12, power: 9.5, height: .6,
  surfaceOffset: .06, tintSurface: true,
  distant: { color: [0.14, 1, 0.76], core: [0.756, 2.820, 2.244] },
}

export default new FloraBlock(Block.Starwort, 'Sternquell', '#62bfe5', {
  pattern: 'starwort', aquatic: true, light: bloomLight,
  shape: [
    [[.45, 0, .45], [.55, .42, .55]],
    [[.25, .42, .43], [.75, .52, .57]],
    [[.43, .43, .23], [.57, .51, .42]],
    [[.44, .42, .58], [.56, .52, .77]],
    [[.41, .52, .41], [.59, .60, .59]],
  ],
})
