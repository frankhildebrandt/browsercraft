import type { Vec3 } from './grid'
import { discoverIslandDimensions, type IslandDimensions } from './island-size'
import { prefabBearings, type LandmarkView } from './prefabs/island/landmark-view'
import { Lighter, lighterBerths } from './prefabs/island/parts/titanic/berth'
import { canvasExtent } from './prefabs/island/parts/titanic/canvas'
import { BOW, Deck, HALF_BEAM } from './prefabs/island/parts/titanic/frame'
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

/** A box of world space between two corners. */
export type WorldBox = readonly [min: Vec3, max: Vec3]

/** The moored liner as a passage needs her: where she lies and the space she alone fills. */
export interface LinerMooring {
  /** The point amidships on the waterline. */
  readonly position: Vec3
  /** Yaw of a look over her bow. */
  readonly heading: number
  /** Boxes that hold the ship and the coal lighters that cast off with her, and nothing of quay and gangways. */
  readonly hull: readonly WorldBox[]
}

const [, KEEL_LEVEL, FIRST_STATION] = canvasExtent.min
const [, HEIGHT, STATIONS] = canvasExtent.size
/** How far the boats swing out past the ship's side on the boat deck. */
const BOAT_OUTREACH = 3
/** Her hull and upperworks, the band of the boat deck with the boats that hang outboard and the berths of the coal lighters, as corner cells. */
const hullCells: readonly (readonly [Vec3, Vec3])[] = [
  [[-HALF_BEAM, KEEL_LEVEL, BOW + FIRST_STATION], [HALF_BEAM, KEEL_LEVEL + HEIGHT - 1, BOW + FIRST_STATION + STATIONS - 1]],
  [[-HALF_BEAM - BOAT_OUTREACH, Deck.boat - 1, BOW + FIRST_STATION], [HALF_BEAM + BOAT_OUTREACH, Deck.boat + 4, BOW + FIRST_STATION + STATIONS - 1]],
  [[Lighter.inboard, Lighter.bottom, BOW + lighterBerths[0]], [Lighter.outboard, Lighter.heap, BOW + lighterBerths[lighterBerths.length - 1] + Lighter.length - 1]],
]

/** The world box around two corner cells of the moored ship. */
function berthedBox(liner: Berthed, [from, to]: readonly [Vec3, Vec3]): WorldBox {
  const a = berthedPoint(liner, from), b = berthedPoint(liner, to)
  return [[Math.min(a[0], b[0]) - .5, Math.min(a[1], b[1]), Math.min(a[2], b[2]) - .5],
    [Math.max(a[0], b[0]) + .5, Math.max(a[1], b[1]) + 1, Math.max(a[2], b[2]) + .5]]
}

/** Where a liner lies moored and which space is hers alone. */
export function linerMooring(liner: Berthed): LinerMooring {
  const [x, y, z] = berthedPoint(liner, [0, 0, 0])
  return { position: [x, y, z], heading: linerHelm(liner).yaw, hull: hullCells.map(cells => berthedBox(liner, cells)) }
}

/** A liner port is discovered at least as large as the smallest island with a coast for the berth. */
export function linerPortDimensions(seed: string, generator: number): IslandDimensions {
  const found = discoverIslandDimensions(seed, generator)
  return Math.min(found.width, found.depth) < LINER_ISLAND ? { width: LINER_ISLAND, depth: LINER_ISLAND } : found
}
