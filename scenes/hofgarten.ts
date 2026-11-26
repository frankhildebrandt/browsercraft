import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour, describeVariants } from './cache-tour/cache-tour'
import { exactWalk } from './cache-tour/walk'

const examples = [
  ['steppe', 5],
  ['kronenfall', 4],
  ['kronenfall', 21],
] as const

/** Stay on the gravel cross so the beds are not trampled. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Hofgarten', design: 'garden-7',
    missing: 'Der Hofgarten fehlt auf dieser Insel.',
  })
  const outerZ = Number(p.configuration.get('Hoflänge'))
  const outerX = Number(p.configuration.get('Hofbreite'))
  const doorX = Number(p.configuration.get('TürX'))
  const doorZ = Number(p.configuration.get('TürZ'))
  const standX = Number(p.configuration.get('StandX'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const northZ = Number(p.configuration.get('NordZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const rooms = Number(p.configuration.get('Räume'))
  const at = cellCentre(p)
  const eye = overlook(terrain, at(0, 16, outerZ + 7), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed, { wege: rooms }),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, exactWalk({ steps: 800, forward: .83, radius: .21 }))
      const entrance = entranceOf(p)
      const portal = at(0, 1, outerZ)
      const center = at(0, 1, 0)
      const arrived = tour.start(entrance) && tour.walk(portal) && tour.walk(center)
      let visited = 0
      let opened = false
      let found = false
      for (const sign of [1, -1] as const) {
        const store = doorX === sign * 3 && doorZ === 0
        if (store && sealed && tour.walk(at(sign * 2, 1, 0))) opened = tour.openGate(sign * 3, 1, 0)
        if (!tour.walk(at(sign * (outerX - 2), 1, 0))) continue
        visited++
        if (store) found = tour.takeChest(Item.Shovel)
        tour.walk(center)
      }
      const northDoor = northZ + 2
      if (doorX === 0 && sealed && tour.walk(at(0, 1, northDoor + 1))) opened = tour.openGate(0, 1, northDoor)
      if (tour.walk(at(0, 1, northZ))) {
        visited++
        if (doorX === 0) found = tour.takeChest(Item.Shovel)
      }
      const back = arrived && tour.walk(portal) && tour.walk(entrance)
      return {
        zugang: arrived, wege: visited, torGeoeffnet: opened, fund: found,
        leuchtmoos: tour.glows(p.world(1, 1, 2)), rueckweg: back,
        varianten: describeVariants(p),
      }
    },
    views: [
      { name: 'garten', eye, target: at(0, 1, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, 2.4, standZ === 0 ? 0 : standZ + 1),
        target: at(chestX, 1.6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
