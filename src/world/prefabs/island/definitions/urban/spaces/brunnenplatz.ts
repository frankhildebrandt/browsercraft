import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Am Brunnenplatz traf sich morgens ein schweigsames Paar beim Wasserholen. Als der Brunnen gesperrt wurde, kamen beide mit leeren Eimern wieder. Da redeten sie endlich miteinander.',
  ] },
  id: 'urban-brunnenplatz', name: 'Brunnenplatz', site: 'urban', family: 'town-space', landmark: true, residents: ['villager'],
  profile: { width: 7, length: 4, height: 4, groundProbeReach: 8 }, trimOffset: 1 }, p => {
  const paving = p.appearance('Pflaster', ['Kalkstein', 'Schiefer']) === 'Kalkstein' ? Block.LimestoneAshlar : Block.SlateAshlar
  const low = paving === Block.LimestoneAshlar ? Block.LimestoneHalf : Block.SlateAshlarHalf
  p.foundation(7, 4, paving, -1)
  p.box(-7, 0, -4, 7, 0, 4, paving)
  p.box(-2, 0, -2, 2, 0, 2, Block.Water)
  for (const x of [-3, 3]) p.box(x, 1, -2, x, 1, 2, low)
  for (const z of [-3, 3]) p.box(-3, 1, z, 3, 1, z, low)
  p.box(0, 0, 0, 0, 2, 0, Block.MarbleFrieze)
  p.cell(0, 3, 0, Block.CopperLantern)
  for (const x of [-6, 6]) {
    p.workspot('water', x, 2, [x, 3], 1)
    p.box(x, 1, -1, x, 1, 1, Block.UpholsteredBench)
    for (const z of [-3, 3]) {
      p.cell(x, 1, z, Block.StonePlanter)
      p.cell(x, 2, z, p.palette.growth)
    }
  }
})
