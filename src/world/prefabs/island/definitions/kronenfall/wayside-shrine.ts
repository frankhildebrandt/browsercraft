import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Das Dach des Schreins brach ein, doch unter den Ranken brannte abends noch Licht. Ein verirrter Junge hatte sich dort eingerichtet, damit andere Verirrte ihn finden konnten.',
  ] },
  id: 'kronenfall-wegschrein', name: 'Verwilderter Wegschrein', site: 'field',
  family: 'crown-shrine', landmark: true, profile: { width: 3, length: 3, height: 5, groundProbeReach: 5, maxGroundRelief: 10 },
  trimOffset: 5 }, p => {
  const relic = p.appearance('Mitte', ['Dornwappen', 'Alte Wachtlaterne'])
  p.foundation(3, 2, Block.MossedAshlar, -1)
  p.box(-3, 0, -2, 3, 0, 2, Block.CrownPaving)
  for (const x of [-2, 2]) {
    p.box(x, 1, -1, x, 3, -1, Block.MossedAshlar)
    p.cell(x, 4, -1, Block.CrownAshlar)
    p.cell(x, 1, 1, Block.GreyBarleyPatch)
  }
  p.box(-2, 3, -1, 2, 3, -1, Block.CrownAshlar)
  p.cell(0, 4, -1, Block.BrambleRelief)
  p.cell(0, 1, -1, Block.MossedAshlar)
  p.cell(0, 2, -1, relic === 'Dornwappen' ? Block.BrambleRelief : Block.WardLantern)
  p.post(0, -1, 3, Block.CrownMarl)
})
