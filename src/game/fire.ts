import { isCampfire, isChest, blocks } from '../blocks/catalog'
import { Block } from '../world/block-ids'
import { burningLight, type LightEmission } from '../blocks/light'
import { doorAt, removeDoor } from '../world/doors'
import { UNKNOWN, cellCoordinates, cellIndex, validCellIndex } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'

const STEP_SECONDS = .5
const SPREAD_TICKS = 4
const MAX_ACTIVE = 256
const NEIGHBORS: readonly Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]

export type FireRecord = [cell: number, block: number, remaining: number]
export interface FireSource { cell: Vec3; kind: LightEmission['kind']; light: LightEmission; height?: number; flame?: Vec3 }

export function validFires(value: unknown, width?: number, depth = width): value is FireRecord[] {
  if (!Array.isArray(value) || value.length > MAX_ACTIVE) return false
  const seen = new Set<number>()
  for (const entry of value) {
    if (!Array.isArray(entry) || entry.length !== 3) return false
    const [cell, block, remaining] = entry
    if (![cell, block, remaining].every(Number.isInteger)) return false
    const fuel = blocks[block]?.burnTicks
    if (!validCellIndex(cell, width, depth) || seen.has(cell) || fuel === undefined) return false
    if (fuel === 0 ? remaining !== 0 : remaining <= 0 || remaining > fuel) return false
    seen.add(cell)
  }
  return true
}

export class Fires {
  private readonly burning = new Map<number, FireRecord>()
  private elapsed = 0
  private lightChanges = 0

  constructor(private readonly world: World, saved: FireRecord[] = []) {
    this.replace(saved)
  }

  get lightRevision() { return this.lightChanges }

  distanceTo([x, y, z]: Vec3, range: number): number {
    let closest = range * range
    for (const cell of this.burning.keys()) {
      const [fx, fy, fz] = cellCoordinates(cell)
      closest = Math.min(closest, (fx + .5 - x) ** 2 + (fy + .5 - y) ** 2 + (fz + .5 - z) ** 2)
    }
    return Math.sqrt(closest)
  }

  replace(records: FireRecord[]) {
    this.burning.clear()
    for (const record of records) this.burning.set(record[0], [...record])
    this.lightChanges++
  }

  has(cell: Vec3) {
    return this.world.inBounds(...cell) && this.burning.has(cellIndex(...cell))
  }

  ignitionReason(cell: Vec3): string {
    if (!this.world.inBounds(...cell) || blocks[this.world.baseAt(...cell)]?.burnTicks === undefined) {
      return 'Nur Holz, Laub und Lagerfeuer lassen sich anzünden.'
    }
    if (isChest(this.world.baseAt(...cell)) && this.world.chests.hasItems(cell)) return 'Leere die Kiste zuerst.'
    if (this.has(cell)) return 'Das brennt bereits.'
    if (this.wet(cell)) return 'Das ist zu nass zum Anzünden.'
    if (this.burning.size >= MAX_ACTIVE) return 'Es brennen bereits zu viele Feuer.'
    return ''
  }

  light(cell: Vec3): boolean {
    if (this.ignitionReason(cell)) return false
    const index = cellIndex(...cell)
    const block = this.world.baseAt(...cell)
    this.burning.set(index, [index, block, blocks[block].burnTicks!])
    this.lightChanges++
    return true
  }

  extinguish(cell: Vec3): boolean {
    return this.world.inBounds(...cell) && this.forget(cellIndex(...cell))
  }

  private forget(index: number) {
    if (!this.burning.delete(index)) return false
    this.lightChanges++
    return true
  }

  relocate(from: Vec3, to: Vec3): boolean {
    const address = cellIndex(...from)
    const record = this.burning.get(address)
    if (!record) return false
    this.burning.delete(address)
    const destination = cellIndex(...to)
    this.burning.set(destination, [destination, record[1], record[2]])
    this.lightChanges++
    return true
  }

  /** Pause fire in unloaded columns and apply world edits only to the original fuel cell. */
  advance(dt: number) {
    if (!this.burning.size) {
      this.elapsed = 0
      return false
    }
    let changed = false
    this.elapsed += dt
    while (this.elapsed >= STEP_SECONDS) {
      this.elapsed -= STEP_SECONDS
      for (const record of [...this.burning.values()]) {
        const [index, block] = record
        const cell = cellCoordinates(index)
        const current = this.world.baseAt(...cell)
        if (current === UNKNOWN) continue
        if (current !== block || this.wet(cell)) changed = this.forget(index) || changed
        else if (!isCampfire(block)) {
          record[2]--
          if (record[2] === 0) {
            if (isChest(block) && this.world.chests.hasItems(cell)) {
              this.forget(index)
              changed = true
              continue
            }
            const door = doorAt(cell, this.world.read)
            if (door?.paired) this.extinguish(door.other)
            removeDoor(this.world, cell)
            this.forget(index)
            changed = true
          } else if (blocks[block].burnTicks! - record[2] >= SPREAD_TICKS) {
            for (const [dx, dy, dz] of NEIGHBORS) {
              if (this.light([cell[0] + dx, cell[1] + dy, cell[2] + dz])) changed = true
            }
          }
        }
      }
    }
    return changed
  }

  sources(): FireSource[] {
    return [...this.world.loadedLightBlocks(), ...this.flames(false)]
  }

  /** Use the saved fire records for distant flames, including fires paused outside loaded chunks. */
  *flames(includeUnloaded: boolean): IterableIterator<FireSource> {
    for (const [index, block] of this.burning.values()) {
      const cell = cellCoordinates(index)
      const current = includeUnloaded ? this.world.knownBlockAt(...cell) : this.world.baseAt(...cell)
      if (current === block || (includeUnloaded && current === UNKNOWN)) {
        const light = blocks[block].litLight ?? burningLight
        yield { cell, kind: light.kind, light }
      }
    }
  }

  snapshot(): FireRecord[] {
    return Array.from(this.burning.values(), record => [...record])
  }

  private wet([x, y, z]: Vec3) {
    return NEIGHBORS.some(([dx, dy, dz]) => dy >= 0 && this.world.read(x + dx, y + dy, z + dz) === Block.Water)
  }
}
