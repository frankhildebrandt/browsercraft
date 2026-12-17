import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { fieldMarketStall, marketCanopies, marketGoods } from '../../../parts/field-market-stall'
import { approach } from '../../../parts/regional/fittings'

export default definePrefab({
  lore: { stories: [
    'Der Händler war übers Meer verschwunden, doch jeden Morgen lag frisches Gemüse da. Seine Kunden hatten den Stand übernommen, damit er nach der Rückkehr noch ein Geschäft vorfand.',
  ] },
  id: 'court-2', name: 'Verlassener Marktstand', family: 'court', residents: ['villager'], site: 'field',
  profile: { ...prefabProfiles.compact, height: 4, maxGroundRelief: 3, requiresAccess: true }, trimOffset: 1,
}, p => {
  const goods = p.appearance('Standware', marketGoods)
  const canopy = p.appearance('Plane', marketCanopies)
  const ochre = canopy === 'Zerrissen' && p.roll(12) > .5
  p.foundation(2, 2)
  p.box(-2, 1, -2, 2, 4, 2, Block.Air)
  p.place(fieldMarketStall, [0, 0, 0], { goods, canopy, ochre, stock: 2 + Math.floor(p.roll(21) * 4) })
  p.cell(-2, 0, 2, Block.MossCobble)
  p.cell(-1, 1, 2, Block.WickerStool)
  p.cell(2, 1, -2, Block.ClayPlanter)
  approach(p, 3)
  p.workspot('sweep', 0, 1, [0, 0], 1)
})
