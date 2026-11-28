import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { slateGable } from '../../parts/slate-gable'
import { entranceSteps } from '../../parts/entrance-steps'

export default definePrefab({
  lore: { stories: [
    'Der Zöllner schrieb beim Rückzug jede Überfahrt als bezahlt an. Im Kassenbuch fehlen die Münzen. Dafür findet man dort die Namen von Familien, die sonst nirgends mehr verzeichnet sind.',
  ] },
  id: 'kronenfall-zollhaus', name: 'Uferzollhaus Grauwehr', site: 'shore',
  family: 'crown-toll', landmark: true, profile: { width: 5, length: 5, height: 8, groundProbeReach: 8, waterBody: 'ocean' },
  trimOffset: 4 }, p => {
  const trim = p.appearance('Fassade', ['Dornwappen', 'Kronenkalk']) === 'Dornwappen' ? Block.BrambleRelief : Block.CrownLimestone
  p.foundation(5, 5, Block.MossedAshlar, -1)
  p.box(-5, 0, -5, 5, 0, 5, Block.CrownPaving)
  p.place(entranceSteps, [-1, 0, 5], { width: 2 })
  p.box(-3, 1, -4, 3, 4, -4, Block.CrownAshlar)
  for (const x of [-3, 3]) {
    p.box(x, 1, -4, x, 4, 2, Block.MossedAshlar)
    p.box(x, 2, -1, x, 3, 0, Block.PilgrimWindow + (p.rotation + 1) % 2)
    p.box(x, 1, 2, Math.sign(x) * 2, 4, 2, Block.CrownAshlar)
    p.cell(x, 1, 4, Block.WardLantern)
  }
  p.box(-3, 4, 2, 3, 4, 2, trim)
  p.place(slateGable, [0, 0, -1], { width: 3, length: 3, eaves: 5 })
  p.cell(-2, 1, -3, Block.FreightCrate)
  p.cell(2, 1, -3, Block.RopeCoil)
})
