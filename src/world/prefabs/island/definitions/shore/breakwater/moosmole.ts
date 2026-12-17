import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { breakwater } from '../../../parts/breakwater'

export default definePrefab({
  lore: { stories: [
    'Auf der Moosmole rutschte der Wächter einmal mitsamt seiner Pfeife aus. Er ließ das Moos an einem Ende wachsen und räumte am anderen einen sicheren Weg für alle Füße frei.',
  ] },
  id: 'breakwater-3', name: 'Moosmole', family: 'breakwater', site: 'shore',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 7,
    maxGroundRelief: 12, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 2,
}, p => {
  const length = p.appearance('Ausleger', [3, 5, 7])
  const side = p.appearance('Bewuchs', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const wall = breakwater(p, { span: 4, length, stone: Block.MossCobble })
  if (!wall) return
  const { y, end } = wall
  for (let x = 1; x <= 4; x++) {
    p.cell(side * x, y + 1, end + 1, x % 2 ? Block.GlowMoss : Block.Moss)
    p.cell(-side * x, y, end, Block.LimestoneAshlar)
  }
  p.post(-side * 4, y + 2, end + 1, Block.TarredTimber)
  p.lantern(-side * 4, y + 3, end + 1)
  p.treasure(-side * 3, y + 1, end + 1, [{ id: Block.MossCobble, count: 4 }, { id: Block.GlowMoss, count: 2 }])
})
