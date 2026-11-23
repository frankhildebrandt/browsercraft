import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'
import type { LightEmission } from '../../light'

export const glowLight: LightEmission = {
  kind: 'glow', color: 0xffd782, reach: 20, power: 16, height: 1.06, surfaceOffset: .06,
  distant: { color: [1, .65, .28], core: [3.1, 2.3, 1.36] },
}

export default new WoodenBlock(Block.Glow, 'Leuchtblock', '#f3ce73', .45, { light: glowLight, textures: 'Glow' })
