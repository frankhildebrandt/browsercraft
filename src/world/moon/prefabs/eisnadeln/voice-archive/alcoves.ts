import { Block as B } from '../../../../block-ids'
import { resonanceBowlId } from '../../../../../blocks/families/resonance-bowl'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { helixWalk } from './helix'
import { NEEDLE, outerRadius } from './plan'

/** Captured lights in the order of the climb. One plinth waits empty, on the next the expedition left its receiver. */
const captured = [B.LeyLight, resonanceBowlId(0, true), B.LitTidePrism, B.WeatherGlass, resonanceBowlId(1, true),
  B.LitRimeLens, undefined, B.MarconiSet, B.LeyLight, resonanceBowlId(2, true), B.LitTidePrism] as const
const STRIDE = 3

/** Cut a niche into the wall beside every third landing of the stair and set a light on its plinth. */
export function alcoves(p: PrefabBuilder) {
  const landings = helixWalk().filter((_, i) => i % STRIDE === 1)
  for (const [i, { x, z, feet }] of landings.entries()) {
    if (i >= captured.length) return
    const reach = Math.hypot(x, z), floor = Math.floor(feet)
    const depth = Math.min(NEEDLE.room + 3, outerRadius(floor + 3) - 1.2)
    const [ux, uz] = [x / reach, z / reach]
    const at = (along: number, side: number) => [Math.round(ux * along - uz * side), Math.round(uz * along + ux * side)]
    for (let along = NEEDLE.room - .4; along <= depth; along += .5) for (const side of [-1, -.5, 0, .5, 1]) {
      const [nx, nz] = at(along, side)
      p.box(nx, floor, nz, nx, floor + (side ? 2 : 3), nz, B.Air)
      p.cell(nx, floor - 1, nz, B.BlackfrostIron)
    }
    const [px, pz] = at(depth, 0), light = captured[i]
    p.cell(px, floor, pz, B.RimeveinPillar)
    if (light !== undefined) p.cell(px, floor + 1, pz, light)
  }
}
