import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'
import { tolerantWalk } from './cache-tour/walk'

const examples = [
  ['steppe', 29],
  ['savanne', 55],
  ['kronenfall', 57],
] as const

/** The passage sits inside the hedge, never on the wall. */
function gapX(pattern: string | number | undefined, level: number, half: number) {
  if (pattern === 'Links') return 1 - half
  if (pattern === 'Rechts') return half - 1
  if (pattern === 'Mitte') return 0
  return level % 2 === 0 ? half - 1 : 1 - half
}

/** Follow the hedge passage and stop once the body has passed the landing. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Verwildertes Beetlabyrinth', design: 'garden-5',
    missing: 'Das verwilderte Beetlabyrinth fehlt auf dieser Insel.',
  })
  const half = Number(p.configuration.get('Halb'))
  const count = Number(p.configuration.get('Hecken'))
  const way = p.configuration.get('Gang')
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
  const eye = overlook(terrain, at(half + 8, 16, 12), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed, { hecken: count }),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, tolerantWalk(900))
      const entrance = entranceOf(p)
      function slide(from: number, to: number, z: number) {
        const sign = Math.sign(to - from)
        let lane = from
        let ok = true
        while (ok && lane !== to) {
          lane += sign
          ok = tour.go(at(lane, 1, z))
        }
        return ok
      }
      let arrived = tour.start(entrance) && tour.go(at(0, 1, 6)) && tour.go(at(0, 1, 5))
      let opened = false
      let passed = 0
      let lane = 0
      for (let level = 0; level < count && arrived; level++) {
        const hedge = 4 - 2 * level
        const gap = gapX(way, level, half)
        arrived = slide(lane, gap, hedge + 1)
        if (arrived && sealed && hedge === doorZ) opened = tour.openGate(doorX, doorY, doorZ)
        if (!arrived || !tour.go(at(gap, 1, hedge)) || !tour.go(at(gap, 1, hedge - 1))) {
          arrived = false
          break
        }
        lane = gap
        passed++
      }
      const found = arrived && tour.go(at(standX, standY, standZ)) && tour.takeChest(Item.Axe)
      return tour.finish({
        arrived: found, entrance, opened, found, moss: p.world(1, 1, 4), stops: 1,
        progress: { hecken: passed },
      })
    },
    views: [
      { name: 'hecke', eye, target: at(0, 2, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(standX, standY + 1.6, standZ + 1), target: at(chestX, chestY + .6, chestZ),
        time: 168, weather: 'clear' },
    ],
  }
})
