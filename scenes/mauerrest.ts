import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'
import { tolerantWalk } from './cache-tour/walk'

const examples = [
  ['herbstwald', 23],
  ['birkenhain', 79],
  ['herbstwald', 97],
] as const

/** Follow the path beside the ruined wall and stop at the far chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Mauerrest', design: 'woodland-ruin-3',
    missing: 'Der Mauerrest im Unterholz fehlt auf dieser Insel.',
  })
  const span = Number(p.configuration.get('Hoflänge'))
  const doorX = Number(p.configuration.get('TürX'))
  const doorY = Number(p.configuration.get('TürY'))
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = cellCentre(p)
  const eye = overlook(terrain, at(8, 16, span), 14)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, tolerantWalk(900))
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance)
      let opened = false
      if (arrived && sealed) opened = tour.openGate(doorX, doorY, doorZ)
      for (let step = span; step >= -span && arrived; step--) arrived = tour.go(at(0, 1, step))
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.ThornPear)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(4, 1, 1) })
    },
    views: [
      { name: 'mauer', eye, target: at(2, 2, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
