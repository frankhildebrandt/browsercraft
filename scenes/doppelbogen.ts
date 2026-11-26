import { Item } from '../src/world/block-ids'
import { pairCourse } from '../src/world/prefabs/island/definitions/mountain/rock-window/doppelbogen-am-grat'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['klippen', 54],
  ['smaragdtal', 7],
  ['smaragdtal', 20],
] as const

/** Walk through both ridge arches and stop at the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Doppelbogen am Grat', design: 'rock-window-7',
    missing: 'Der Doppelbogen am Grat fehlt auf dieser Insel.',
  })
  const rise = Number(p.configuration.get('Hoflänge'))
  const course = pairCourse(rise, z => {
    const [wx, y, wz] = p.world(0, 0, z)
    return terrain.surface(wx, wz) - y
  })
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = cellCentre(p)
  const eye = overlook(terrain, at(8, standY + 8, rise), 18)
  return {
    island, detailDistance: 6, chunks: around(p, 4),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance)
      let opened = false
      for (const step of course) {
        if (!arrived) break
        if (sealed && step.z === course[0].z) opened = tour.openGate(0, step.deck + 1, step.z)
        arrived = tour.go(at(0, step.deck + 1, step.z))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.GoldIngot)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(-4, standY, 1) })
    },
    views: [
      { name: 'grat', eye, target: at(0, standY, Math.floor(rise / 2)), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
