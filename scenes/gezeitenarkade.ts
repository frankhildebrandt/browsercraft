import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['suedsee', 24],
  ['suedsee', 40],
] as const

/** Walk the tide arcade and stop beside the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Gezeitenarkade', design: 'shore-arch-7',
    missing: 'Die Gezeitenarkade fehlt auf dieser Insel.',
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
  const eye = overlook(terrain, at(-5, standY + 6, doorZ + 1), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 4),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const span = (Number(p.configuration.get('Hofbreite')) - 1) / 2
      const entrance = at(span, 1, 1)
      let arrived = tour.start(entrance)
      let opened = false
      for (let step = span; step >= -span && arrived; step--) {
        if (sealed && step === -span) {
          opened = tour.openGate(-span, 1, 1)
          break
        }
        arrived = tour.go(at(step, 1, 1))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.Saltbeans)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(mossX, mossY, mossZ) })
    },
    views: [
      { name: 'arkade', eye, target: at(0, standY + 2, 1), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(chestX, chestY + 1.6, chestZ + 2),
        target: at(chestX, chestY + .4, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
