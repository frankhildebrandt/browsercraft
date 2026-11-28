import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { slateGable } from '../../parts/slate-gable'
import { entranceSteps } from '../../parts/entrance-steps'

export default definePrefab({
  lore: { stories: [
    'Der Brachenhof stand so lange leer, dass der Hafer von selbst wiederkam. Eine Flüchtlingsfamilie nahm eine Handvoll und hinterließ einen Zettel. Im nächsten Herbst brachte sie einen Sack zurück.',
  ] },
  id: 'kronenfall-hof', name: 'Brachenhof', site: 'field',
  family: 'crown-farm', landmark: true, profile: { width: 8, length: 8, height: 9, groundProbeReach: 11 },
  trimOffset: 2 }, p => {
  const barn = p.appearance('Scheune', ['Strohlager', 'Leere Dreschhalle'])
  const rows = p.appearance('Ackerfurchen', [3, 4])
  p.foundation(7, 7, Block.MossedAshlar, -1)
  p.box(-7, 0, -7, 7, 0, 7, Block.FallowTurf)
  p.box(-1, 0, -7, 1, 0, 7, Block.CrownMarl)
  p.place(entranceSteps, [-1, 0, 7], { width: 2 })
  for (let i = 0; i < rows; i++) {
    const z = -5 + i * 3
    p.box(-7, 0, z, -2, 0, z, Block.TilledEarth)
    for (let x = -7; x <= -2; x++) if (p.roll(291, x, z) > .32) p.cell(x, 1, z, Block.GreyBarleyPatch)
  }
  p.box(2, 0, -6, 7, 0, 3, Block.CrownPaving)
  for (const x of [2, 7]) {
    p.box(x, 1, -6, x, 2, 3, Block.MossedAshlar)
    p.box(x, 3, -6, x, 4, 3, Block.MapleBoards)
    for (const z of [-6, -2, 3]) p.box(x, 1, z, x, 4, z, Block.MapleLog)
  }
  p.box(2, 1, -6, 7, 4, -6, Block.MapleBoards)
  p.box(2, 4, 3, 7, 4, 3, Block.MapleLog)
  p.place(slateGable, [5, 0, -1], { width: 3, length: 4, eaves: 5, breach: barn !== 'Strohlager' })
  p.cell(6, 1, -4, barn === 'Strohlager' ? Block.HayBale : Block.FreightCrate)
  p.cell(3, 1, -4, Block.WardLantern)
  p.box(-7, 1, 7, -3, 1, 7, Block.OakFence)
})
