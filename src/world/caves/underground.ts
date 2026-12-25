import type { CaveRoof } from 'slop3.js/voxel/caves'
import type { Vec3 } from '../grid'
import type { CaveStyle } from './cave-biomes'
import type { CaveBrush } from './cave-brush'
import type { CaveHub } from './cave-hub'
import type { CaveMouth } from './cave-mouth'

/** Everything below the entrances of an island, generated one chunk at a time. */
export interface Underground {
  stamp(brush: CaveBrush, cx: number, cz: number, roof: CaveRoof): void
  connectMouth(mouth: CaveMouth, style: CaveStyle): void
  /** Lead from a point down to a dry cavern. Only possible before the first chunk is carved. */
  descend?(from: Vec3, bend?: number, width?: number): boolean
  /** Main caverns near the surface, from the middle of the island outwards. */
  caverns?(): Iterable<CaveHub>
}
