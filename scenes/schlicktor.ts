import { Item } from '../src/world/block-ids'
import { SIZE, chunkOf } from '../src/world/grid'
import { defineScene } from '../tools/scenes/scene'
import { cacheSite, cellCentre, overlook } from './cache-tour/cache-site'
import { cacheExpectations, CacheTour } from './cache-tour/cache-tour'

const examples = [
  ['suedsee', 101],
  ['suedsee', 56],
] as const

/** Walk the air passage of the silt gate and stop beside the chest. */
export default defineScene(parameters => {
  const { island, terrain, site: p } = cacheSite(parameters, {
    examples, name: 'Schlicktor', design: 'submerged-ruin-4',
    missing: 'Das Schlicktor fehlt auf dieser Insel.',
  })
  const standX = Number(p.configuration.get('StandX'))
  const standY = Number(p.configuration.get('StandY'))
  const standZ = Number(p.configuration.get('StandZ'))
  const chestX = Number(p.configuration.get('KistenX'))
  const chestY = Number(p.configuration.get('KistenY'))
  const chestZ = Number(p.configuration.get('KistenZ'))
  const mossX = Number(p.configuration.get('MoosX'))
  const mossY = Number(p.configuration.get('MoosY'))
  const mossZ = Number(p.configuration.get('MoosZ'))
  const sealed = p.configuration.get('Verschluss') === 'Eichentor'
  const [cx, cz] = [chunkOf(p.x), chunkOf(p.z)]
  const chunkWindow = (center: number, min: number, max: number): [number, number] => [
    Math.max(Math.ceil(min / SIZE), center - 3), Math.min(Math.floor((max + 1) / SIZE) - 1, center + 3),
  ]
  const at = cellCentre(p)
  const eye = overlook(terrain, at(5, standY + 6, 6), 8)
  return {
    island, detailDistance: 6, chunks: {
      x: chunkWindow(cx, terrain.minX, terrain.maxX), z: chunkWindow(cz, terrain.minZ, terrain.maxZ),
    },
    expected: cacheExpectations(sealed),
    build(scene) {
      const tour = new CacheTour(scene, p, island.seed)
      const entrance = at(0, 1, 3)
      let arrived = tour.start(entrance)
      let opened = false
      for (let step = 3; step >= -1 && arrived; step--) {
        if (sealed && step === -1) {
          opened = tour.openGate(0, 1, -1)
          break
        }
        arrived = tour.go(at(0, 1, step))
      }
      if (arrived) arrived = tour.go(at(standX, standY, standZ))
      const found = arrived && tour.takeChest(Item.BrinePearl)
      return tour.finish({ arrived, entrance, opened, found, moss: p.world(mossX, mossY, mossZ) })
    },
    views: [
      { name: 'tor', eye, target: at(0, standY + 2, 0), time: 150, weather: 'clear' },
      { name: 'fund', eye: at(chestX + 2, chestY + 1.6, chestZ + 1),
        target: at(chestX, chestY + .4, chestZ), time: 168, weather: 'clear' },
    ],
  }
})