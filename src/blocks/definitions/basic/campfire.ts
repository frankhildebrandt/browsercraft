import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'
import { fireGlow, type LightEmission } from '../../light'

export const campfireLight: LightEmission = {
  kind: 'campfire', color: 0xff933e, reach: 24, power: 24, height: .68, flicker: true, distant: fireGlow,
}

const stoneColors = [0x9c9c88, 0x6d7476, 0x8f9892, 0x929087, 0x787675, 0xa5a093, 0x7c8884, 0x9a8d7d]
export const campfireRocks = stoneColors.map((color, index) => {
  const angle = index * Math.PI / 4
  return {
    color, orientation: angle * 1.7,
    size: [.133, .100 + index % 3 * .014, .121] as const,
    center: [Math.cos(angle) * .333, .12, Math.sin(angle) * .333] as const,
  }
})
export const campfireLogProfile = { topRadius: .067, bottomRadius: .084, sides: 7 }
export const campfireLogs = [0, 1, 2, 3].map(index => {
  const bottom = index < 2
  return {
    length: .60 - index * .032, orientation: bottom ? .21 : Math.PI * .52,
    center: [bottom ? 0 : (index % 2 - .5) * .19, bottom ? .095 : .211,
      bottom ? (index % 2 - .5) * .21 : 0] as const,
    shade: bottom ? .68 : .85, color: bottom ? 0x644230 : 0x925734,
  }
})

export default new WoodenBlock(Block.Campfire, 'Lagerfeuer', '#b27343', .38, {
  solid: false, render: 'campfire', occludes: false, burnTicks: 0, litLight: campfireLight,
})
