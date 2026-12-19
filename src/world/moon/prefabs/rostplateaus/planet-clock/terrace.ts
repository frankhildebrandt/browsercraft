import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { sculpt } from '../../drawing/sculpt'
import { FLOOR, TERRACE, orbits, type Works } from './plan'

/** Night sky underfoot with one metal track for every orbit. */
export function skyFloor(p: PrefabBuilder, { ring }: Works, sky: number) {
  const tracks = new Set<number>(Object.values(orbits).map(({ reach }) => reach))
  sculpt(p, [-TERRACE, FLOOR, -TERRACE], [TERRACE, FLOOR, TERRACE], (x, _y, z) => {
    const r = Math.hypot(x, z)
    if (r >= TERRACE - .4) return
    if (r >= TERRACE - 1.2) return B.LimestoneAshlar
    if (r < 3.4) return B.SteelGrating
    return tracks.has(Math.round(r)) ? ring : sky
  })
}

/** Two round steps; every tread is one block deep, so the clock can be entered from any side without jumping. */
export function steps(p: PrefabBuilder) {
  const foot = TERRACE + 1.6
  sculpt(p, [-TERRACE - 3, 0, -TERRACE - 3], [TERRACE + 3, FLOOR, TERRACE + 3], (x, y, z) => {
    const r = Math.hypot(x, z)
    if (y === 0) return r < foot ? B.BasaltBricks : undefined
    const full = y === 1 ? foot : TERRACE - .4
    if (r < full) return y === 1 ? B.LimestoneAshlar : undefined
    return r < full + 1 ? B.LimestoneHalf : undefined
  })
}
