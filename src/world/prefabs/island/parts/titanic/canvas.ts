import type { DoorBlock } from '../../../../../blocks/families/door-block'
import { architectureDirections } from '../../../../../blocks/geometry'
import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { BOW, KEEL, LENGTH } from './frame'

const MIN_X = -18
const WIDTH = 37
const MIN_S = -6
const DEPTH = LENGTH + 14
const HEIGHT = 72
const UNTOUCHED = 0xffff

/** The cells a canvas spans: its lowest corner as athwartships X, level and station, and its size along each. */
export const canvasExtent = { min: [MIN_X, KEEL, MIN_S], size: [WIDTH, HEIGHT, DEPTH] } as const

/** Local horizontal directions as block orientations count them: +Z (aft), -X (port), -Z (forward), +X (starboard). */
export const Toward = { aft: 0, port: 1, forward: 2, starboard: 3 } as const

/**
 * The ship in her own frame: athwartships X, level Y above the waterline block and the station aft of the stem.
 * Parts overwrite each other freely; only the final cells reach the prefab, merged into boxes.
 */
export class ShipCanvas {
  private readonly cells = new Uint16Array(WIDTH * HEIGHT * DEPTH).fill(UNTOUCHED)
  private readonly locked = new Uint8Array(WIDTH * HEIGHT * DEPTH)

  constructor(private readonly turn: number) {}

  private address(x: number, y: number, s: number) {
    const cx = x - MIN_X, cy = y - KEEL, cs = s - MIN_S
    return cx < 0 || cx >= WIDTH || cy < 0 || cy >= HEIGHT || cs < 0 || cs >= DEPTH ? -1 : cx + WIDTH * (cs + DEPTH * cy)
  }

  /** Draw a fitting. The shell plating and the sea outside it stay as the hull left them. */
  set(x: number, y: number, s: number, block: number) {
    const address = this.address(x, y, s)
    if (address >= 0 && !this.locked[address]) this.cells[address] = block
  }

  /** Draw part of the watertight shell, or cut it on purpose for a sidelight or a shaft. */
  plate(x: number, y: number, s: number, block: number) {
    const address = this.address(x, y, s)
    if (address < 0) return
    this.cells[address] = block
    this.locked[address] = 1
  }

  /** Keep later fittings out of the sea beside the hull at one level of one station. */
  seal(y: number, s: number, half: number) {
    for (let x = MIN_X; x < MIN_X + WIDTH; x++) {
      const address = this.address(x, y, s)
      if (address >= 0 && Math.abs(x) > half) this.locked[address] = 1
    }
  }

  /** The block drawn so far, or undefined where the ship leaves the island untouched. */
  get(x: number, y: number, s: number) {
    const address = this.address(x, y, s)
    const block = address < 0 ? UNTOUCHED : this.cells[address]
    return block === UNTOUCHED ? undefined : block
  }

  fill(x0: number, y0: number, s0: number, x1: number, y1: number, s1: number, block: number) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) {
      for (let s = Math.min(s0, s1); s <= Math.max(s0, s1); s++) {
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, s, block)
      }
    }
  }

  /** Draw the same cell on the port and starboard side. */
  pair(x: number, y: number, s: number, block: number) {
    this.set(x, y, s, block)
    this.set(-x, y, s, block)
  }

  /** Replace only cells that already hold `from`, such as wall panels that become windows. */
  swap(x0: number, y0: number, s0: number, x1: number, y1: number, s1: number, from: number, block: number) {
    for (let y = y0; y <= y1; y++) for (let s = s0; s <= s1; s++) for (let x = x0; x <= x1; x++) {
      if (this.get(x, y, s) === from) this.set(x, y, s, block)
    }
  }

  /** Both halves of a bed whose head lies `toward` the given ship direction from its foot. */
  bed(x: number, y: number, s: number, toward: number) {
    const [dx, ds] = architectureDirections[toward]
    this.set(x, y, s, this.facing(Block.Bed, toward))
    this.set(x + dx, y, s + ds, this.facing(Block.Bed, toward) + 4)
  }

  /** Both leaves of a closed door whose panel stands on the edge of its cell `toward` the given ship direction. */
  door(x: number, y: number, s: number, kind: DoorBlock, toward: number) {
    const facing = (this.turn + toward + 2) % 4
    this.set(x, y, s, kind.stateId(facing, false, false))
    this.set(x, y + 1, s, kind.stateId(facing, false, true))
  }

  /** A four-way block state that looks `toward` a ship direction wherever the prefab is turned. */
  facing(block: number, toward: number) { return block + (this.turn + toward) % 4 }

  /** A two-way block state: axis 0 spans the beam, axis 1 runs fore and aft. */
  across(block: number, axis = 0) { return block + (this.turn + axis) % 2 }

  /** Quarter turns of the prefab, for blocks whose linked offsets were rotated ahead of time. */
  get bearing() { return this.turn }

  /** Write every drawn cell to the prefab as the fewest boxes a greedy sweep finds. */
  emit(p: PrefabBuilder) {
    const { cells } = this
    const done = new Uint8Array(cells.length)
    const row = WIDTH * DEPTH
    for (let cy = 0; cy < HEIGHT; cy++) for (let cs = 0; cs < DEPTH; cs++) for (let cx = 0; cx < WIDTH; cx++) {
      const start = cx + WIDTH * (cs + DEPTH * cy)
      const block = cells[start]
      if (block === UNTOUCHED || done[start]) continue
      const free = (address: number) => cells[address] === block && !done[address]
      let ex = cx
      while (ex + 1 < WIDTH && free(start + ex + 1 - cx)) ex++
      const rowFree = (address: number) => { for (let i = 0; i <= ex - cx; i++) if (!free(address + i)) return false; return true }
      let es = cs
      while (es + 1 < DEPTH && rowFree(start + (es + 1 - cs) * WIDTH)) es++
      const slabFree = (address: number) => { for (let i = 0; i <= es - cs; i++) if (!rowFree(address + i * WIDTH)) return false; return true }
      let ey = cy
      while (ey + 1 < HEIGHT && slabFree(start + (ey + 1 - cy) * row)) ey++
      for (let y = cy; y <= ey; y++) for (let s = cs; s <= es; s++) done.fill(1, cx + WIDTH * (s + DEPTH * y), ex + 1 + WIDTH * (s + DEPTH * y))
      p.box(cx + MIN_X, cy + KEEL, BOW + cs + MIN_S, ex + MIN_X, ey + KEEL, BOW + es + MIN_S, block)
    }
  }
}

export const AIR = Block.Air
