import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { roof } from '../../../parts/roof'

export default definePrefab({
  lore: { stories: [
    'Im Gartenhof säte jedes Kind eine andere Blume für den abwesenden Hausmeister. Als er zurückkam, konnte er an der Größe der Pflanzen ablesen, wie lange jede Familie auf ihn gewartet hatte.',
  ] },
  id: 'urban-gartenhof', residents: ['villager', 'gardener'], name: 'Städtischer Gartenhof', site: 'urban', family: 'town-space', landmark: true,
  profile: { width: 7, length: 4, height: 4, groundProbeReach: 8 }, trimOffset: 2 }, p => {
  const bed = p.appearance('Beete', ['Kräutergarten', 'Lichtergarten']) === 'Kräutergarten' ? Block.BogFern : Block.Moonbell
  p.foundation(7, 4, Block.CutStone, -1)
  p.box(-7, 0, -4, 7, 0, 4, Block.Meadow)
  p.box(-1, 0, -4, 1, 0, 4, Block.GardenPaving)
  p.box(-7, 0, -1, 7, 0, 1, Block.GardenPaving)
  for (const x of [-6, -3, 3, 6]) for (const z of [-3, 3]) {
    p.workspot('water', x, z - Math.sign(z), [x, z], 1)
    p.box(x, 1, z, x + 1, 1, z, Block.ClayPlanter)
    p.box(x, 2, z, x + 1, 2, z, bed)
  }
  for (const x of [-2, 2]) for (const z of [-2, 2]) p.box(x, 1, z, x, 4, z, p.palette.beam)
  p.place(roof, [0, 4, 0], { halfWidth: 2, halfLength: 2, slope: .66 })
  for (const x of [-2, 2]) p.cell(x, 1, 0, Block.WickerStool)
})
