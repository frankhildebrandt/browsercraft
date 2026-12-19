import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { column, eachColumn } from '../../drawing/sculpt'
import { FLOWER, NEEDLE } from './plan'

const PETALS = 9
const INNER = 15

/** Height of the leaning blade over a point, given the distance from the axis and from the blade's middle line. */
function petal(radius: number, across: number, height: number) {
  const lean = (radius - INNER) / (FLOWER - INNER)
  if (lean < 0 || lean > 1) return
  const rise = 1 + lean ** .8 * height
  const width = lean < .3 ? 1.4 + lean * 5 : 2.9 * (1 - lean) / .7 + .2
  if (Math.abs(across) <= width) return rise
}

/** A ring of ice blades with a lit vein. They lean away from the needle and open towards the visitors. */
export function iceFlower(p: IslandPrefab, vein: number) {
  eachColumn(FLOWER, (x, z) => {
    const radius = Math.hypot(x, z), spacing = Math.PI * 2 / (PETALS + 1)
    const turn = Math.round(Math.atan2(x, z) / spacing)
    if (turn === 0) return
    const across = Math.sin(Math.atan2(x, z) - turn * spacing) * radius
    const height = 11 + Math.round(p.roll(6, turn) * 8)
    const top = petal(radius, across, height)
    if (top === undefined) return
    const low = Math.max(0, Math.floor(petal(radius - 1.6, across, height) ?? 0))
    column(p, x, z, low, Math.round(top), y => {
      if (Math.abs(across) < .6 && y > 1 && y < top) return vein
      return y < 3 ? B.StormCopper : B.Rimeglass
    })
  })
}

/** The broken tip, lying where it fell beside the flower and still faintly lit. */
export function fallenTip(p: IslandPrefab, voice: number) {
  const x = FLOWER - 2
  for (let z = -8; z <= 9; z++) {
    const half = Math.round(3 - (z + 8) * .18)
    for (let dx = -half; dx <= half; dx++) p.box(x + dx, 0, z, x + dx, half * 2 - Math.abs(dx), z, z > 5 ? B.Snow : B.Ice)
    if (z % 3 === 0) p.cell(x, half * 2, z, voice)
  }
}

/** Lesser needles grown against the foot, uneven in height, so that the tower has a near and a far side. */
export function sideNeedles(p: IslandPrefab) {
  for (const [i, [bearing, height]] of [[2.1, 34], [-2.5, 25], [-1.2, 17]].entries()) {
    const cx = Math.sin(bearing) * (NEEDLE.foot - .5), cz = Math.cos(bearing) * (NEEDLE.foot - .5)
    const tall = height + Math.round(p.roll(8, i) * 5), thick = 2 + height / 13
    eachColumn(FLOWER, (x, z) => {
      const reach = Math.hypot(x - cx, z - cz)
      if (reach > thick || Math.hypot(x, z) < NEEDLE.room + 1.5) return
      const top = Math.round(tall * (1 - reach / thick) ** .75)
      if (top > 0) column(p, x, z, 1, top, y => y > tall - 6 ? B.Snow : y > 9 ? B.Ice : B.Rimeglass)
    })
  }
}
