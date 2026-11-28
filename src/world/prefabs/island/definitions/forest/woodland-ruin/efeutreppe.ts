import { Block } from '../../../../../block-ids'
import type { PrefabBuilder } from '../../../prefab-builder'
import { definePrefab } from '../../../prefab-design'
import { terraceSteps } from '../../../parts/terrace-steps'
import { approach } from '../../../parts/regional/fittings'

export default definePrefab({
  lore: { stories: [
    'Die Efeutreppe verschwand jeden Sommer ein wenig mehr. Eine alte Frau zog an der letzten sichtbaren Ranke und fand den unteren Absatz wieder, auf dem sie ihren Mann zuerst geküsst hatte.',
  ] },
  id: 'woodland-ruin-2', name: 'Efeutreppe', family: 'woodland-ruin', site: 'forest',
  profile: { width: 4, length: 5, height: 6, groundProbeReach: 7, maxGroundRelief: 6,
    faceUphill: 'back', requiresAccess: true }, trimOffset: 1,
}, p => {
  const rise = p.appearance('Stufenzahl', [3, 4, 5])
  const route = p.appearance('Aufstieg', ['Gerade', 'Absatz links', 'Absatz rechts'])
  const ivy = p.appearance('Bewuchs', ['Grüner Saum', 'Dichter Kletterefeu']) === 'Dichter Kletterefeu'
  const x = route === 'Gerade' ? 0 : route === 'Absatz links' ? -2 : 2
  const middle = x === 0 ? rise : Math.ceil(rise / 2)
  landing(p, -1, 1, 0, 3, 3)
  p.place(ivyFlight, [0, 0, 3], { rise: middle, ivy })
  const turn = 2 - middle
  if (x) {
    landing(p, Math.min(-1, x - 1), Math.max(1, x + 1), middle, turn, turn)
    p.place(ivyFlight, [x, middle, turn], { rise: rise - middle, ivy })
  }
  const top = 1 - rise + Number(!x)
  landing(p, x - 2, x + 2, rise, top - 2, top)
  p.box(x - 2, rise + 1, top - 2, x - 1, rise + 1, top - 2, Block.MossedAshlar)
  p.box(x + 1, rise + 1, top - 2, x + 2, rise + 1, top - 2, Block.MossedAshlar)
  p.cell(x - 2, rise + 1, top - 1, Block.WoodenSeat)
  p.cell(x + 2, rise + 1, top - 1, Block.GlowMoss)
  p.cell(x, rise, top - 1, Block.CompassMosaic)
  p.post(x, 0, top - 3, Block.MossCobble)
  p.box(x, 1, top - 3, x, rise, top - 3, Block.WallIvy + p.rotation)
  p.box(x, rise + 1, top - 3, x, rise + 3, top - 3, Block.Air)
  approach(p, 4)
})

/** Support the stair run with mossy cheek walls and keep growth clear of the middle lane. */
function ivyFlight(p: PrefabBuilder, { rise, ivy }: { rise: number; ivy: boolean }) {
  for (let step = 1; step <= rise; step++) {
    for (const x of [-1, 0, 1]) p.post(x, step - 1, -step, Block.MossCobble)
    for (const side of [-1, 1]) {
      p.post(side * 2, step, -step, Block.MossedAshlar)
      if (step === 1 || ivy && step % 2 === 1) {
        p.cell(side * 2, step + 1, -step, Block.MossCobble)
      }
    }
  }
  p.place(terraceSteps, [-1, 0, 0], { rise, width: 3, base: Block.MossCobble, stair: Block.StoneStairs })
  for (let step = 1; step <= rise; step++) {
    if (step !== 1 && (!ivy || step % 2 === 0)) continue
    for (const side of [-1, 1]) p.cell(side, step + 1, -step, Block.WallIvy + (p.rotation + (side < 0 ? 1 : 3)) % 4)
  }
}

function landing(p: PrefabBuilder, minX: number, maxX: number, y: number, minZ: number, maxZ: number) {
  for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) p.post(x, y, z, Block.MossCobble)
  p.box(minX, y + 1, minZ, maxX, y + 3, maxZ, Block.Air)
}
