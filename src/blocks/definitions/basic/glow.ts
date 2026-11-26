import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'
import type { LightEmission } from '../../light'

export const glowLight: LightEmission = {
  kind: 'glow', color: 0xffd782, reach: 20, power: 16, height: 1.06, surfaceOffset: .06,
  distant: { color: [1, .65, .28], core: [3.1, 2.3, 1.36] },
}

/**
 * The glow light of a lamp body: it sits `height` blocks up in the middle of the glass, so light leaves through the
 * panes instead of sitting on the lid.
 */
export function lampLight(height: number): LightEmission {
  return { ...glowLight, height, surfaceOffset: undefined }
}

export default new WoodenBlock(Block.Glow, 'Leuchtblock', '#f3ce73', .45, { light: glowLight, textures: 'Glow' })
