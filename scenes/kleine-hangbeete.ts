import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'
import { tolerantWalk } from './cache-tour/walk'

const examples = [
  ['steppe', 8],
  ['savanne', 16],
  ['savanne', 5],
] as const

/** Match the builder: a switchback changes side on every terrace. */
function stairSide(climb: string | number | undefined, level: number) {
  if (climb === 'Links') return -1
  if (climb === 'Rechts') return 1
  return level % 2 === 0 ? 1 : -1
}

/** Follow the terrace paving and stop once the body has passed the landing. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Kleine Hangbeete', design: 'garden-2',
    missing: 'Die kleinen Hangbeete fehlen auf dieser Insel.',
  })
  const levels = Number(p.configuration.get('Ebenen'))
  const half = Number(p.configuration.get('Halb'))
  const climb = p.configuration.get('Treppe')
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
  const pathOf = (level: number) => stairSide(climb, level) * (half - 1)
  const edgeOf = (level: number) => 2 - 3 * level
  const eye = overlook(terrain, at(half + 8, levels + 10, 10), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed, { ebenen: levels }),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, tolerantWalk(900))
      const entrance = entranceOf(p)
      const path0 = pathOf(0)
      let arrived = tour.start(entrance) && tour.go(at(0, 1, 2))
      let opened = false
      arrived &&= tour.go(at(path0, 1, 2))
      let visited = 0
      let found = false
      for (let level = 0; level < levels && arrived; level++) {
        const edge = edgeOf(level)
        const feet = level + 1
        const path = pathOf(level)
        if (!tour.go(at(path, feet, edge))) {
          arrived = false
          break
        }
        if (sealed && doorY === feet && !opened) opened = tour.openGate(doorX, doorY, doorZ)
        if (!tour.go(at(path, feet, edge - 1))) {
          arrived = false
          break
        }
        visited++
        if (doorY === feet) found = tour.takeChest(Item.Hoe)
        if (level === levels - 1) break
        const next = pathOf(level + 1)
        const crossed = next === path ||
          (tour.go(at(path, feet, edge)) && tour.go(at(next, feet, edge)) && tour.go(at(next, feet, edge - 1)))
        if (!crossed || !tour.go(at(next, feet + 1, edge - 3))) arrived = false
      }
      return tour.finish({
        arrived, entrance, opened, found, moss: p.world(0, 1, 1), stops: 1, progress: { ebenen: visited },
      })
    },
    views: [
      { name: 'hang', eye, target: at(0, 2, -2), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.2, standZ + 1), target: at(chestX, chestY + .6, chestZ),
        time: 168, weather: 'clear' },
    ],
  }
})
