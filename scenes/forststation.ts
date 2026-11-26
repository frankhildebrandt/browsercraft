import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['birkenhain', 25],
  ['temperate', 24],
  ['herbstwald', 25],
] as const

/** Follow the station and stop once the body has reached the cell. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Forststation', design: 'woodland-hut-5',
    missing: 'Die Forststation fehlt auf dieser Insel.',
  })
  const span = Number(p.configuration.get('Hoflänge'))
  const office = Number(p.configuration.get('FlügelX'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = cellCentre(p)
  const eye = overlook(terrain, at(office * 8, 12, span), 16)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance)
      let opened = false
      if (arrived && sealed) opened = tour.openGate(0, 1, span)
      for (let step = span; step >= -span && arrived; step--) arrived = tour.go(at(0, 1, step))
      for (let step = -span + 1; step <= 0 && arrived; step++) arrived = tour.go(at(0, 1, step))
      if (arrived) arrived = tour.go(at(office * 2, 1, 0))
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.Windgrain)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(5, 1, 2) })
    },
    views: [
      { name: 'station', eye, target: at(office * 2, 2, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
