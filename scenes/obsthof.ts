import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'
import { tolerantWalk } from './cache-tour/walk'

const examples = [
  ['herbstwald', 2],
  ['nebelwald', 25],
  ['birkenhain', 22],
] as const

/** Follow the orchard and stop once the body has passed the last trees. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Obsthof', design: 'grove-5',
    missing: 'Der verwilderte Obsthof fehlt auf dieser Insel.',
  })
  const span = Number(p.configuration.get('Hoflänge'))
  const width = Number(p.configuration.get('Hofbreite'))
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
  const fruit = p.configuration.get('Obst')
  const fruitId = fruit === 'Pflaumen' ? Item.SlopePlums : fruit === 'Dornbirnen' ? Item.ThornPear : Item.AmberApricots
  const at = cellCentre(p)
  const eye = overlook(terrain, at(width + 6, 22, span + 4), 16)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, tolerantWalk(900))
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance) && tour.go(at(0, 1, span))
      for (let step = span - 1; step >= 1 && arrived; step--) arrived = tour.go(at(0, 1, step))
      let opened = false
      if (arrived && sealed) opened = tour.openGate(doorX, doorY, doorZ)
      if (arrived) arrived = tour.go(at(0, 1, 0))
      for (let step = -1; step >= -span && arrived; step--) arrived = tour.go(at(0, 1, step))
      arrived &&= tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(fruitId)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(5, 1, 2), stops: 1 })
    },
    views: [
      { name: 'hof', eye, target: at(0, 3, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
