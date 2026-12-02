import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { alpsteinHut, hutHearth } from '../../parts/alpstein-hut'

export default definePrefab({
  lore: { stories: [
    'In der Almhütte schliefen auf dem Rückweg mehr Menschen als beim Aufstieg. Der Wirt zählte eines Abends nach. Die Wanderer hatten alle unterwegs jemanden aufgelesen.',
  ] },
  id: 'wander-almhuette', name: 'Almhütte am Wanderweg', family: 'refuge', site: 'mountain',
  profile: { width: 2, length: 2, height: 4, groundProbeReach: 3 }, trimOffset: 2,
}, p => {
  const eaves = alpsteinHut(p, 2, 2)
  const side = p.appearance('Feuerstelle', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  hutHearth(p, side, -1, eaves)
  p.cell(-side, 1, -1, Block.DiningTable)
  p.cell(-side, 2, -1, Block.PlaceSetting)
  p.cell(-side, 1, 0, Block.WoodenSeat)
  p.cell(0, 3, -1, Block.HangingLantern)
  p.box(0, 4, -2, 0, 4, -1, Block.TarredTimber)
})
