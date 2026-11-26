import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['suedsee', 66],
  ['suedsee', 171],
] as const

/** Walk through the coast gate and stop beside the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Kuestentor', design: 'shore-arch-8',
    missing: 'Das Küstentor fehlt auf dieser Insel.',
  })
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
  const eye = overlook(terrain, at(10, standY + 10, 10), 14)
  return {
    island, detailDistance: 6, chunks: around(p, 4),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = at(0, 1, 4)
      let arrived = tour.start(entrance)
      let opened = false
      for (let step = 4; step >= -1 && arrived; step--) {
        if (sealed && step === -1) {
          opened = tour.openGate(0, 1, -1)
          break
        }
        arrived = tour.go(at(0, 1, step))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.TinIngot)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(mossX, mossY, mossZ) })
    },
    views: [
      { name: 'tor', eye, target: at(0, standY + 3, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(chestX + 2, chestY + 1.6, chestZ + 1),
        target: at(chestX, chestY + .4, chestZ), time: 168, weather: 'clear' },
    ],
  }
})