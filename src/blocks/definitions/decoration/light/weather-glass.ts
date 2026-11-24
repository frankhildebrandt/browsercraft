import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WeatherGlass, 'Wetterglas', '#8cc9df', {
  category: 'light', pattern: 'weatherDial', top: 'metal', inspection: 'weather',
  shape: [
    [[.11, 0, .13], [.89, .15, .87]], [[.27, .15, .3], [.73, .31, .7]],
    [[.34, .31, .35], [.66, .94, .65]], [[.15, .46, .25], [.85, .79, .75]],
    [[.3, .91, .3], [.7, 1, .7]],
  ],
  light: { kind: 'glow', color: 0x9cdafb, reach: 8, power: 6, height: .64,
    distant: { color: [.51, .82, 1], core: [1.43, 2.28, 2.75] } },
  ingredients: [[Item.Glass, 2], [Block.RimeveinPillar, 1], [Item.CopperIngot, 1]],
})
