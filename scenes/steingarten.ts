import { Item } from '../src/world/block-ids'
import { defineScene } from '../tools/scenes/scene'
import { around, cacheSite, cellCentre, entranceOf, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'
import { tolerantWalk } from './cache-tour/walk'

const examples = [
  ['savanne', 1],
  ['kronenfall', 4],
  ['savanne', 20],
] as const

/** Follow the gravel and stop once the body has passed the landing. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Steingarten', design: 'garden-3',
    missing: 'Der Steingarten fehlt auf dieser Insel.',
  })
  const length = Number(p.configuration.get('Hoflänge'))
  const width = Number(p.configuration.get('Hofbreite'))
  const form = p.configuration.get('Hof')
  const keep = p.configuration.get('Fund')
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
  const veranda = form === 'Veranda'
  const at = cellCentre(p)
  const eye = overlook(terrain, at(width + 8, 14, length + 6), 8)
  return {
    island, detailDistance: 6, chunks: around(p, 3),
    expected: cacheExpectations(sealed, { kies: true, veranda: true }),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed, tolerantWalk(900))
      const entrance = entranceOf(p)
      let arrived = tour.start(entrance) && tour.go(at(0, 1, length))
      for (let step = length - 1; step >= 0 && arrived; step--) arrived = tour.go(at(0, 1, step))
      let climbed = !veranda
      if (arrived && veranda) {
        climbed = tour.go(at(0, 2, -2))
        if (keep !== 'Nord') arrived = climbed && tour.go(at(0, 1, 0))
      }
      let opened = false
      if (arrived && keep === 'Nord') {
        let step = veranda ? -2 : 0
        const approach = doorZ + 1
        while (arrived && step > approach) {
          step--
          arrived = tour.go(at(0, doorY, step))
        }
        if (arrived && sealed) opened = tour.openGate(doorX, doorY, doorZ)
        arrived &&= tour.go(at(standX, standY, standZ))
      } else if (arrived) {
        const sign = Math.sign(doorX)
        for (let x = sign; x !== doorX && arrived; x += sign) arrived = tour.go(at(x, 1, 0))
        if (arrived && sealed) opened = tour.openGate(doorX, doorY, doorZ)
        arrived &&= tour.go(at(standX, standY, standZ))
      }
      const found = arrived && tour.takeChest(Item.StonePick)
      return tour.finish({
        arrived, entrance, opened, found, moss: p.world(1, 1, 2), stops: 1,
        progress: { kies: arrived, veranda: climbed },
      })
    },
    views: [
      { name: 'kies', eye, target: at(0, 2, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: standZ === chestZ ? at(standX, standY + 1.6, standZ + 1) : at(standX, standY + 1.6, standZ - Math.sign(chestZ - standZ)),
        target: at(chestX, chestY + .6, chestZ), time: 168, weather: 'clear' },
    ],
  }
})
