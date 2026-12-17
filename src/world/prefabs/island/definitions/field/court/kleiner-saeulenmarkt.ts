import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { fieldMarketStall, marketGoods } from '../../../parts/field-market-stall'
import { approach } from '../../../parts/regional/fittings'

type StallSite = readonly [x: number, z: number, turn: 0 | 1 | 3]
const layouts = ['Längsgasse', 'Hufeisen', 'Inselstände'] as const

export default definePrefab({
  lore: { stories: [
    'Der kleinste Stand hatte keine Markise. Die Säulen warfen aber den besten Schatten. Bald mieteten die Kaufleute ihn stundenweise und die kleine Händlerin kaufte sich ihr Dach.',
  ] },
  id: 'court-4', name: 'Kleiner Säulenmarkt', family: 'court', residents: ['villager'], site: 'field',
  profile: { ...prefabProfiles.grand, width: 6, length: 5, maxGroundRelief: 4, requiresAccess: true }, trimOffset: 3,
}, p => {
  const w = p.width, l = p.length
  const layout = p.appearance('Anordnung', layouts)
  const count = p.appearance('Marktstände', [2, 3, 4])
  const season = p.appearance('Boden', ['Frisch gefegt', 'Moos in den Fugen'])
  const firstGoods = p.appearance('Handelsware', marketGoods)
  const ochre = p.appearance('Markttücher', ['Leinen', 'Ocker']) === 'Ocker'
  p.foundation(w, l)
  p.box(-w, 1, -l, w, 4, l, Block.Air)
  for (let z = -l; z <= l; z++) {
    for (const x of [-w, w]) {
      p.cell(x, 0, z, season === 'Moos in den Fugen' && p.roll(30, x, z) > .54 ? Block.MossCobble : p.palette.trim)
    }
    p.box(-1, 0, z, 1, 0, z, Block.GardenPaving)
  }
  p.cell(0, 0, 0, Block.CompassMosaic)
  for (const side of [-1, 1]) {
    const end = side * w, inner = side * 2
    for (const x of [inner, end]) {
      p.box(x, 1, -l, x, 3, -l, Block.GraniteColumn)
      p.cell(x, 4, -l, p.palette.stone)
    }
    p.box(inner, 4, -l, end, 4, -l, p.palette.trim)
    p.cell(side * 2, 1, l, Block.StonePlanter)
    p.cell(side * 2, 2, l, p.palette.growth)
    p.lantern(side * w, 1, l)
  }
  const offset = marketGoods.indexOf(firstGoods)
  for (const [i, [x, z, turn]] of stallSites(layout, w, l).slice(0, count).entries()) {
    p.place(fieldMarketStall, [x, 0, z], {
      goods: marketGoods[(offset + i) % marketGoods.length],
      ochre: i % 2 === 0 ? ochre : !ochre,
      ...(i === 0 && { trade: true, stock: 2 + Math.floor(p.roll(34) * 3) }),
    }, turn)
  }
  approach(p, l + 1)
  p.workspot('sweep', 0, 2, [0, 1], 1)
})

/** Arrange booths around a clear central aisle shared by all three plans. */
function stallSites(layout: typeof layouts[number], w: number, l: number): readonly StallSite[] {
  const side = w - 1, row = l - 2
  switch (layout) {
    case 'Längsgasse': return [[-side, row, 3], [side, row, 1], [-side, -row, 3], [side, -row, 1]]
    case 'Hufeisen': return [[-3, -l + 2, 0], [3, -l + 2, 0], [-side, 2, 3], [side, 2, 1]]
    case 'Inselstände': return [[-3, -1, 0], [3, 1, 0], [-3, 3, 0], [3, -3, 0]]
  }
}
