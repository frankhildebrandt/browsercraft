import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['suedsee', 184],
  ['suedsee', 95],
] as const

/** Walk the quay beside the salt basin and stop at the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Salztor', design: 'shore-arch-1',
    missing: 'Das Salztor fehlt auf dieser Insel.',
  })
  const lane = Number(p.configuration.get('StandX'))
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
  const eye = overlook(terrain, at(2, standY + 11, 11), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 4),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = at(lane, 1, 4)
      let arrived = tour.start(entrance)
      let opened = false
      for (let step = 4; step >= -1 && arrived; step--) {
        if (sealed && step === -1) {
          opened = tour.openGate(lane, 1, -1)
          break
        }
        arrived = tour.go(at(lane, 1, step))
      }
      if (arrived) arrived = tour.go(at(lane, standY, standZ))
      const found = arrived && tour.takeChest(Item.Saltbeans)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(mossX, mossY, mossZ) })
    },
    views: [
      { name: 'schleuse', eye, target: at(0, standY + 2, 1), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(chestX, chestY + 1.6, chestZ + 2),
        target: at(chestX, chestY + .4, chestZ), time: 168, weather: 'clear' },
    ],
  }
})