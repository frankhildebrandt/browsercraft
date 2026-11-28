import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Die erste Windhüterin richtete die Warte nach ihren trocknenden Tüchern aus. Der Baumeister lachte, bis der nächste Orkan von genau der Seite kam, die sie frei gelassen hatte.',
  ] },
  id: 'fjord-windstone-tower', name: 'Windsteinwarte', site: 'mountain', family: 'fjord-beacon', landmark: true,
  profile: { width: 4, length: 4, height: 9, groundProbeReach: 6 }, trimOffset: 2 }, p => {
  const height = p.appearance('Turmhöhe', [7, 9, 11])
  const cap = p.appearance('Brüstung', ['Flechtband', 'Offene Wacht'])
  p.foundation(3, 3, Block.FjordStonework)
  for (const x of [-2, 2]) p.box(x, 1, -2, x, height, 2, Block.FjordStonework)
  p.box(-1, 1, -2, 1, height, -2, Block.FjordStonework)
  p.box(-1, 3, 2, 1, height, 2, Block.KnotworkStone)
  p.box(-2, height + 1, -2, 2, height + 1, 2, Block.TarredTimber)
  p.cell(0, height + 1, -1, Block.Air)
  p.box(0, 1, -1, 0, height + 1, -1, Block.LarchLadder + (p.rotation + 2) % 4)
  for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
    p.cell(x, height + 2, z, cap === 'Flechtband' ? Block.KnotworkStone : Block.FjordStonework)
    p.cell(x, height + 3, z, Block.FjordBeacon)
  }
})
