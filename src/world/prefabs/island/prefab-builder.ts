import { bedPartner } from '../../bed'
import type { Vec3 } from '../../grid'
import { Block } from '../../block-ids'
import type { FoodPlant } from '../../../blocks/families/forage-block'
import type { NpcChore, PrefabWorkspot } from '../../../game/npcs/npc-chores'
import type { NpcRole } from '../../../game/npcs/npc-roles'

export interface PrefabPalette {
  stone: number
  trim: number
  wood: number
  beam: number
  growth: number
  light: number
  food: FoodPlant
}

export type TerrainHeight = (x: number, z: number) => number
export interface PrefabAccess { readonly at: Vec3; readonly outward: readonly [number, number] }
export interface PrefabChest {
  readonly at: Vec3
  readonly loot: readonly { readonly id: number; readonly count: number }[]
}
/** A resident who keeps to one place of a prefab: where it stands and the point it faces, in world coordinates. */
export interface PrefabPost { readonly role: NpcRole; readonly at: Vec3; readonly toward: Vec3 }
type AddBox = (from: Vec3, to: Vec3, block: number) => void
type PrefabPart<Options> = (builder: PrefabBuilder, options: Options) => void
type QuarterTurn = 0 | 1 | 2 | 3

/** Draw a prefab in local coordinates while sharing its world-space voxel output. */
export class PrefabBuilder {
  constructor(private readonly origin: Vec3, readonly rotation: number, readonly palette: PrefabPalette,
    protected readonly surface: TerrainHeight, private readonly addBox: AddBox,
    private readonly addAccess?: (access: PrefabAccess) => void,
    private readonly addChest?: (chest: PrefabChest) => void,
    private readonly addWorkspot?: (spot: PrefabWorkspot) => void,
    private readonly addPost?: (post: PrefabPost) => void) {}

  /** Compose a part in this frame with an offset and an optional clockwise quarter turn. */
  place<Options>(part: PrefabPart<Options>, at: Vec3, options: Options, turn: QuarterTurn = 0) {
    const frame = new PrefabBuilder(this.world(...at), (this.rotation + turn) % 4, this.palette, this.surface,
      this.addBox, this.addAccess, this.addChest, this.addWorkspot, this.addPost)
    part(frame, options)
  }

  world(x: number, y: number, z: number): Vec3 {
    const [wx, wy, wz] = this.origin
    switch (this.rotation) {
      case 1: return [wx - z, wy + y, wz + x]
      case 2: return [wx - x, wy + y, wz - z]
      case 3: return [wx + z, wy + y, wz - x]
      default: return [wx + x, wy + y, wz + z]
    }
  }

  cell(x: number, y: number, z: number, block: number) { this.box(x, y, z, x, y, z, block) }

  /** Place both halves in the rotated world frame. Facing runs south, west, north, east. */
  bed(x: number, y: number, z: number, facing: number) {
    const foot = this.world(x, y, z)
    const block = Block.Bed + (facing + this.rotation) % 4
    const head = bedPartner(foot, block)!
    this.addBox(foot, foot, block)
    this.addBox(head.cell, head.cell, head.block)
  }

  /** Place a chest with initial contents in the current part's coordinates. */
  treasure(x: number, y: number, z: number, loot: PrefabChest['loot']) {
    this.cell(x, y, z, Block.Chest)
    this.addChest?.({ at: this.world(x, y, z), loot })
  }

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) {
    this.addBox(this.world(x0, y0, z0), this.world(x1, y1, z1), block)
  }

  ground(x: number, z: number) {
    const [wx, y, wz] = this.world(x, 0, z)
    return this.surface(wx, wz) - y
  }

  /** Register the public approach on natural ground or at an explicit landing elevation. */
  access(x: number, z: number, y = this.ground(x, z)) {
    const at = this.world(x, y, z)
    const [nx, , nz] = this.world(x, 0, z + 1)
    this.addAccess?.({ at, outward: [nx - at[0], nz - at[2]] })
  }

  /**
   * Register a spot where a resident does `chore`, standing on the local column (`x`, `z`) and working towards the
   * local point (`tx`, `tz`). `y` is the local feet height and defaults to just above the terrain.
   */
  workspot(chore: NpcChore, x: number, z: number, [tx, tz]: readonly [number, number], y = this.ground(x, z) + 1) {
    const [wx, wy, wz] = this.world(x, y, z)
    const [fx, , fz] = this.world(tx, y, tz)
    this.addWorkspot?.({ chore, at: [wx + .5, wy, wz + .5], toward: [fx + .5, wy + 1, fz + .5] })
  }

  /**
   * Give a resident of `role` a fixed place instead of the spot before the door: it lives and works with its feet in
   * the local cell (`x`, `y`, `z`) and faces the local point (`tx`, `tz`).
   */
  stationResident(role: NpcRole, x: number, y: number, z: number, [tx, tz]: readonly [number, number]) {
    const [wx, wy, wz] = this.world(x, y, z)
    const [fx, , fz] = this.world(tx, y, tz)
    this.addPost?.({ role, at: [wx + .5, wy, wz + .5], toward: [fx + .5, wy + 1, fz + .5] })
  }

  /** Extend a local post to the terrain underneath it. */
  post(x: number, y: number, z: number, block: number) {
    const at = this.world(x, y, z)
    const floor = this.surface(at[0], at[2])
    this.addBox([at[0], Math.max(1, Math.min(floor, at[1])), at[2]], at, block)
  }

  lantern(x: number, y: number, z: number) { this.cell(x, y, z, this.palette.light) }
}
