import { Block as B } from '../../../../block-ids'
import { cableState } from '../../../../../blocks/families/bridge-cable'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { column, eachColumn } from '../../drawing/sculpt'

/** The ice spike on which the canopy came to hang, its height, and how far the cloth spreads towards the capsule. */
export const SPIKE = { x: -17, z: -3, height: 9 } as const
const SPREAD = 8
const HALF_FAN = 1.25
const GORES = 7
/** Local X at which the lines leave the hull. */
const HULL = -3

/** Height of the cloth over a column beside the spike, or zero outside the fan. */
function clothAt(x: number, z: number) {
  const reach = Math.hypot(x, z), bearing = Math.atan2(z, x)
  if (reach > SPREAD + .5 || Math.abs(bearing) > HALF_FAN) return 0
  return 1 + Math.round((SPIKE.height - 3) * Math.max(0, 1 - reach / SPREAD) ** 1.5)
}

/** The canopy as a fan of red and white gores, hung on an ice spike and still tied to the capsule. */
export function parachute(p: IslandPrefab) {
  eachColumn(SPREAD, (dx, dz) => {
    const top = clothAt(dx, dz), x = SPIKE.x + dx, z = SPIKE.z + dz
    if (!top) return
    const low = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([sx, sz]) => clothAt(dx + sx, dz + sz)).filter(Boolean), top)
    const gore = Math.floor((Math.atan2(dz, dx) / HALF_FAN + 1) / 2 * GORES)
    p.box(x, low, z, x, top, z, gore % 2 ? B.CanvasLinen : B.AntifoulingPlate)
  })
  spike(p)
  const line = B.HempBridgeCable + cableState(p.rotation % 2 ? 2 : 0, 2, 2).offset
  for (const z of [-2, 0, 2]) p.box(SPIKE.x + SPREAD + 1, 1, SPIKE.z + z, HULL, 1, SPIKE.z + z, line)
}

/** A needle of ice like its neighbours, with a snowy point above the cloth. */
function spike(p: IslandPrefab) {
  eachColumn(2, (dx, dz) => {
    const top = Math.round(SPIKE.height * (1 - Math.hypot(dx, dz) / 2.8))
    if (top > 0) column(p, SPIKE.x + dx, SPIKE.z + dz, 1, top, y => y > SPIKE.height - 2 ? B.Snow : B.Rimeglass)
  })
}
