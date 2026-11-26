import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['klippen', 7],
  ['klippen', 27],
  ['klippen', 34],
] as const

/** Walk onto the lookout and stop beside the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Aussichtskanzel', design: 'observatory-4',
    missing: 'Die Aussichtskanzel fehlt auf dieser Insel.',
  })
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const mossX = Number(p.configuration.get('MoosX'))
  const mossY = Number(p.configuration.get('MoosY'))
  const mossZ = Number(p.configuration.get('MoosZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = cellCentre(p)
  const [{ at: [ax, , az] }] = p.accessPoints
  let fromZ = doorZ + 1
  let fromX = 0
  for (let z = doorZ; z <= doorZ + 8; z++) for (const x of [0, 1]) {
    const [wx, , wz] = p.world(x, 0, z)
    if (wx === ax && wz === az) {
      fromZ = z
      fromX = x
    }
  }
  const eye = overlook(terrain, at(-5, standY + 6, doorZ + 1), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 4),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance)
      let opened = false
      const stepY = (z: number, lane: number) => {
        if (z <= doorZ + 1) return 1
        return Math.max(doorZ + 2 - z, p.ground(lane, z)) + 1
      }
      for (let step = fromZ; step >= standZ && arrived; step--) {
        const lane = step > doorZ ? fromX : 0
        if (sealed && step === doorZ) opened = tour.openGate(0, 1, doorZ)
        arrived = tour.go(at(lane, stepY(step, lane), step))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.Sunprism)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(mossX, mossY, mossZ) })
    },
    views: [
      { name: 'kanzel', eye, target: at(0, standY + 1, 1), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(chestX, chestY + 1.6, chestZ + 2),
        target: at(chestX, chestY + .4, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
