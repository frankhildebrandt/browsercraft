import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-thunder-ring', name: 'Windring', site: 'field', family: 'expedition-stone-ring',
  profile: { width: 7, length: 7, height: 5, groundProbeReach: 9 }, trimOffset: 4, landmark: true }, p => {
  const stones = p.appearance('Setzung', [6, 8, 10])
  for (let i = 0; i < stones; i++) {
    const angle = (i + .5) * 2 * Math.PI / stones
    const x = Math.round(Math.cos(angle) * (p.width - 1)), z = Math.round(Math.sin(angle) * (p.length - 1))
    const height = 1 + Math.floor(p.roll(51, x, z) * p.height)
    p.post(x, 0, z, Block.SunstoneBrick)
    p.box(x, 1, z, x, height, z, i % 2 ? p.palette.stone : Block.SunstoneBrick)
    p.cell(x, height + 1, z, i % 3 ? p.palette.trim : Block.CobaltVane)
  }
  for (let d = -4; d <= 4; d++) {
    p.post(0, 0, d, Block.CompassMosaic)
    p.post(d, 0, 0, Block.CompassMosaic)
  }
  p.cell(0, 1, 0, Block.ChartPlinth)
  p.cell(0, 2, 0, Block.Sunlens)
})
