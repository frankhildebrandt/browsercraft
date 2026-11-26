import { Block } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'
import { tolerantWalk } from './cache-tour/walk'

const examples = [
  ['nebelwald', 1],
  ['nebelwald', 15],
  ['nebelwald', 8],
] as const

/** Follow the broken corduroy and stop once the body has passed the landing. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Knüppeldamm', design: 'bridge-3',
    missing: 'Der gebrochene Knüppeldamm fehlt auf dieser Insel.',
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
  const tread = Number(p.configuration.get('TrittX'))
  const kind = p.configuration.get('Bruch')
  const gaps = new Set(kind === 'Zwei Lücken' ? [2, -2] : kind === 'Eine Lücke' ? [2] : [])
  const at = cellCentre(p)
  const eye = overlook(terrain, at(width + 8, 14, span + 6), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, tolerantWalk(900))
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance) && tour.go(at(0, 1, span))
      let opened = false
      let step = span
      while (arrived && step > -span) {
        const next = step - 1
        if (gaps.has(next) && tread !== 0) {
          arrived = tour.go(at(tread, 1, step)) && tour.go(at(tread, 1, next)) && tour.go(at(0, 1, next - 1))
          step = next - 1
        } else if (next === 0 && sealed) {
          opened = tour.openGate(doorX, doorY, doorZ)
          arrived = arrived && tour.go(at(0, 1, 0))
          step = 0
        } else {
          arrived = tour.go(at(0, 1, next))
          step = next
        }
      }
      arrived &&= tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Block.RopeCoil)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(3, 1, 1), stops: 1 })
    },
    views: [
      { name: 'damm', eye, target: at(0, 2, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
