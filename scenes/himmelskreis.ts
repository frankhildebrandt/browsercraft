import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['klippen', 18],
  ['klippen', 56],
  ['klippen', 83],
] as const

/** Walk into the sky circle and stop at the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Himmelskreis', design: 'observatory-2',
    missing: 'Der Himmelskreis fehlt auf dieser Insel.',
  })
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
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
  const eye = overlook(terrain, at(doorZ + 2, standY + 8, doorZ), 12)
  return {
    island, detailDistance: 6, chunks: around(p, 4),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance)
      let opened = false
      const stepY = (z: number, x: number) => {
        if (z <= doorZ + 1) return 1
        return Math.max(doorZ + 2 - z, p.ground(x, z)) + 1
      }
      for (let step = fromZ; step >= standZ && arrived; step--) {
        const x = step > doorZ ? fromX : 0
        if (sealed && step === doorZ) opened = tour.openGate(0, 1, doorZ)
        arrived = tour.go(at(x, stepY(step, x), step))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.Crystal)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(-2, 2, -1) })
    },
    views: [
      { name: 'kreis', eye, target: at(0, standY + 2, -2), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(chestX, chestY + 1.6, chestZ + 2),
        target: at(chestX, chestY + .4, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
