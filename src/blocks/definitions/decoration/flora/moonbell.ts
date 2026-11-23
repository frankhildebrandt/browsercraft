import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'
import type { LightEmission } from '../../../light'

export const sporeLight: LightEmission = {
  kind: 'spore', color: 0xd797ff, reach: 11, power: 8, height: .68,
  surfaceOffset: .06, tintSurface: true,
  distant: { color: [0.61, 0.25, 1], core: [1.884, 1.020, 2.820] },
}

export default new FloraBlock(Block.Moonbell, 'Mondkelch', '#a28ad0', {
  pattern: 'moonbell', light: sporeLight,
  shape: [
    [[.44, 0, .43], [.55, .64, .56]],
    [[.29, .33, .42], [.44, .42, .57]],
    [[.52, .24, .39], [.74, .33, .58]],
    [[.33, .62, .32], [.67, .72, .68]],
    [[.25, .72, .27], [.74, .83, .74]],
    [[.40, .82, .39], [.60, .92, .60]],
  ],
})
