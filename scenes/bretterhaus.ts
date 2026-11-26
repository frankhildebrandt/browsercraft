import { Item } from '../src/world/block-ids'
import { crownCourse } from '../src/world/prefabs/island/definitions/forest/woodland-hut/bretterhaus-in-den-kronen'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['birkenhain', 22],
  ['birkenhain', 24],
  ['herbstwald', 19],
] as const

/** Climb into the canopy house and stop once the body is in the room. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Bretterhaus', design: 'woodland-hut-7',
    missing: 'Das Bretterhaus in den Kronen fehlt auf dieser Insel.',
  })
  const rise = Number(p.configuration.get('Höhe'))
  const course = crownCourse(rise, z => {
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
      if (arrived) arrived = tour.go(at(0, standY, -1))
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.CloudHaws)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(4, standY, -1) })
    },
    views: [
      { name: 'haus', eye, target: at(0, standY, -1), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
