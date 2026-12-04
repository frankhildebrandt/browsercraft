import type { Vec3 } from './grid'
import { discoverIslandDimensions, type IslandDimensions } from './island-size'
import { prefabBearings, type LandmarkView } from './prefabs/island/landmark-view'
import { helmAt, shipPoint } from './prefabs/island/parts/titanic/machinery-plan'

export const LINER_ID = 'ozeandampfer-titanic'
/** Smallest island side that leaves a coast long enough for the berth. */
export const LINER_ISLAND = 512
/** How far from the wheel a helmsman may stand to set a course. */
const HELM_REACH = 4.5

type Berthed = Pick<LandmarkView, 'x' | 'y' | 'z' | 'bearing'> & { design: Pick<LandmarkView['design'], 'id'> }

/** World position of a point in the moored ship, following the quarter turn of her berth. */
function berthedPoint({ x: wx, y: wy, z: wz, bearing }: Berthed, [x, y, z]: Vec3): Vec3 {
  const [dx, dz] = [[x, z], [-z, x], [-x, -z], [z, -x]][prefabBearings.indexOf(bearing)]
  return [wx + dx + .5, wy + y, wz + dz + .5]
}

/** Where the helmsman stands behind the wheel, looking over the bow. */
export function linerHelm(liner: Berthed): { position: Vec3; yaw: number } {
  const position = berthedPoint(liner, shipPoint(helmAt))
  const [aheadX, , aheadZ] = berthedPoint(liner, shipPoint([helmAt[0], helmAt[1], helmAt[2] - 1]))
  return { position, yaw: Math.atan2(position[0] - aheadX, position[2] - aheadZ) }
}

/** The liner whose wheelhouse holds `position`, if any. */
export function linerAtHelm(site: Berthed | undefined, position: Vec3) {
  if (site?.design.id !== LINER_ID) return false
  const [x, y, z] = linerHelm(site).position
  return Math.abs(position[1] - y) < 2 && Math.hypot(position[0] - x, position[2] - z) <= HELM_REACH
}

/** A liner port is discovered at least as large as the smallest island with a coast for the berth. */
export function linerPortDimensions(seed: string, generator: number): IslandDimensions {
  const found = discoverIslandDimensions(seed, generator)
  return Math.min(found.width, found.depth) < LINER_ISLAND ? { width: LINER_ISLAND, depth: LINER_ISLAND } : found
}
