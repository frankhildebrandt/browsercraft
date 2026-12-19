import { Block as B } from '../../../block-ids'
import type { IslandPrefab } from '../../../prefabs/island/island-prefab'
import type { LunarPad } from '../lunar-prefab'

/** Middle column, half-width and first and last row of a sight line. */
interface SightLine { readonly x: number; readonly half: number; readonly from: number; readonly to: number }

/** The strip of ground a sight line needs: whatever pillars stand on it are levelled in the relief itself. */
export const felled = ({ x, half, from, to }: SightLine): LunarPad =>
  ({ halfWidth: half, halfLength: (to - from) / 2, blend: 3, ahead: (from + to) / 2, aside: x })

/** Pave a sight line, the more worn the further it leads away from its site. */
export function avenue(p: IslandPrefab, { x: middle, half, from, to }: SightLine) {
  for (let side = 1 - half; side < half; side++) for (let z = from; z <= to; z++) {
    const x = middle + side
    if (p.roll(70, x, z) >= (z - from) / (to - from)) {
      p.cell(x, p.ground(x, z), z, Math.abs(side) === half - 1 ? B.BlackfrostIron : B.RunePavement)
    }
  }
}
