import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { shelter } from '../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'In der Almhütte schliefen auf dem Rückweg mehr Menschen als beim Aufstieg. Der Wirt zählte eines Abends nach. Die Wanderer hatten alle unterwegs jemanden aufgelesen.',
  ] },
  id: 'wander-almhuette', name: 'Almhütte am Wanderweg', family: 'refuge', site: 'mountain',
  profile: { width: 2, length: 2, height: 4, groundProbeReach: 3 }, trimOffset: 2,
}, prefab => {
  const { stone, wood, beam } = prefab.palette
  const h = prefab.height
  const roofSlope = prefab.appearance('Dach', [.7, 1.05])
  prefab.box(-2, 1, -2, 2, h + 2, 3, Block.Air)
  prefab.foundation(2, 2, stone)
  prefab.box(-1, 0, -1, 1, 0, 2, wood)
  prefab.post(0, 0, 3, wood)
  prefab.place(shelter, [0, 0, 0], { halfWidth: 2, halfLength: 2, height: h, slope: roofSlope })
  for (const x of [-1, 1]) prefab.box(x, 1, 2, x, 2, 2, wood)
  prefab.box(0, 3, 2, 0, 3, 2, beam)
  prefab.box(1, h - 1, -1, 1, h + 3, -1, stone)
})
