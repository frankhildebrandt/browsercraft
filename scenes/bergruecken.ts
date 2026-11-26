import { Item } from '../src/world/block-ids'
import { ridgeCourse } from '../src/world/prefabs/island/definitions/mountain/wall/bergruecken-der-zinnen'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['klippen', 14],
  ['smaragdtal', 4],
  ['windnadeln', 5],
] as const

/** Follow the ridge and stop once the body has reached the step. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Bergrücken', design: 'wall-2',
    missing: 'Der Bergrücken der Zinnen fehlt auf diesem Berg.',
  })
  const leg = Number(p.configuration.get('First'))
  const arm = Number(p.configuration.get('Arm'))
  const rise = Number(p.configuration.get('Anstieg'))
  const endZ = Number(p.configuration.get('ZielZ'))
  const bend = Number(p.configuration.get('Winkel')) === 1 ? 'Ein Winkel'
    : endZ > leg ? 'S-Bogen' : 'Zwei Winkel'
  const course = ridgeCourse(leg, arm, rise, bend, (x, z) => {
    const [wx, y, wz] = p.world(x, 0, z)
    return terrain.surface(wx, wz) - y
  })
  const doorY = Number(p.configuration.get('TürY'))
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const at = cellCentre(p)
  const eye = overlook(terrain, at(arm + 8, standY + 12, leg / 2), 22)
  return {
    island, detailDistance: 8, chunks: around(p, 5),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = entranceOf(p)
      const clear = tour.start(entrance)
      let arrived = clear
      let opened = false
      for (const step of course) {
        if (!arrived) break
        if (sealed && step.x === 0 && step.z === 2) opened = tour.openGate(0, doorY, 2)
        arrived = tour.go(at(step.x, step.deck + 1, step.z))
      }
      arrived &&= tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.StormRivet)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(standX + 3, standY, standZ), stops: 4 })
    },
    views: [
      { name: 'ruecken', eye, target: at(0, course[0].deck + 2, Math.floor(leg / 2)), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
