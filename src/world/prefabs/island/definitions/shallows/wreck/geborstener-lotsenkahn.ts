import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { boatFrame } from '../../../parts/boat-frame'

export default definePrefab({
  lore: { stories: [
    'Im Lotsenkahn fand ein Fischer die Karte seines eigenen Hafens. Ein nasser Daumen hatte die gefährlichste Untiefe verwischt. Er zeichnete sie sofort auf alle Karten im Dorf neu ein.',
  ] },
  id: 'wreck-7', name: 'Geborstener Lotsenkahn', family: 'wreck', site: 'shallows',
  profile: { width: 2, length: 6, height: 9, groundProbeReach: 6, minimumWaterDepth: 4 }, trimOffset: 6,
}, p => {
  const { y, side, l } = boatFrame(p, 'keel', 2, 4)
  const h = p.appearance('Peilstange', [4, 5, 6])
  p.box(0, y + 1, l - 1, 0, y + h, l - 1, Block.TarredTimber)
  for (let i = 2; i < h; i += 2) p.cell(0, y + i, l - 1, Block.IvoryTile)
  p.cell(0, y + h + 1, l - 1, Block.CopperLantern)
  p.box(-1, y + 1, -l + 1, 1, y + 1, -l + 1, Block.PineDeck)
  p.cell(0, y + 2, -l + 1, Block.ChartPlinth)
  p.cell(-side, y + 1, 1, Block.SurveyStone)
  p.treasure(-side, y + 1, -1, [{ id: Block.CompassMosaic, count: 1 }, { id: Block.SurveyStone, count: 2 }])
})
