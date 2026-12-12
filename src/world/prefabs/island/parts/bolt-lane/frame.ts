import cedarDoor from '../../../../../blocks/definitions/doors/cedar-door'
import { Block } from '../../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'
import type { NpcChore } from '../../../../../game/npcs/npc-chores'
import type { Vec3 } from '../../../../grid'
import type { Side } from './plan'

/** Local bearings as block states number them. */
export const Bearing = { uphill: 0, west: 1, downhill: 2, east: 3 } as const
type Bearing = typeof Bearing[keyof typeof Bearing]

/** Draws the one plan of the lane as it is or mirrored along the hillside. */
export class LaneFrame {
  constructor(readonly p: PrefabBuilder, private readonly side: Side) {}

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: number) {
    this.p.box(this.side * x0, y0, z0, this.side * x1, y1, z1, block)
  }

  cell(x: number, y: number, z: number, block: number) { this.p.cell(this.side * x, y, z, block) }
  post(x: number, y: number, z: number, block: number) { this.p.post(this.side * x, y, z, block) }
  ground(x: number, z: number) { return this.p.ground(this.side * x, z) }

  /** State of a stair or roof block that rises towards `bearing`. */
  rising(block: number, bearing: Bearing) { return block + (this.p.rotation + this.turned(bearing)) % 4 }

  /** State of a window whose pane runs along the rock face. */
  pane(block: number) { return block + this.p.rotation % 2 }

  bed(x: number, y: number, z: number, head: Bearing) { this.p.bed(this.side * x, y, z, this.turned(head)) }

  /**
   * Hang a cedar door on the inner edge of its wall, so that the leaf lies in the shadow of the reveal. Its iron
   * bolts are set into the wall inside, on the left of whoever wants to leave in either version of the plan.
   */
  door(x: number, y: number, z: number, ajar: boolean) {
    const facing = (this.p.rotation + 2) % 4
    for (const upper of [false, true]) this.cell(x, y + Number(upper), z, cedarDoor.stateId(facing, ajar, upper))
    this.p.cell(this.side * x - 1, y + 1, z + 1, Block.IronLadder + facing)
  }

  /** Place a part that looks the same from both sides. */
  place<Options>(part: (p: PrefabBuilder, options: Options) => void, [x, y, z]: Vec3, options: Options) {
    this.p.place(part, [this.side * x, y, z], options)
  }

  treasure(x: number, y: number, z: number, loot: PrefabChest['loot']) { this.p.treasure(this.side * x, y, z, loot) }

  workspot(chore: NpcChore, x: number, z: number, [tx, tz]: readonly [number, number], y: number) {
    this.p.workspot(chore, this.side * x, z, [this.side * tx, tz], y)
  }

  private turned(bearing: Bearing) {
    return this.side === -1 && bearing % 2 ? (bearing + 2) % 4 : bearing
  }
}
