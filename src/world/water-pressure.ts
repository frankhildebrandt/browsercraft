import { cellCoordinates, cellIndex, type BlockReader, type Vec3 } from './grid'
import { CARDINALS, WATER_STRENGTH } from './water-level'

const CONNECTION_LIMIT = 512
const RISE_LIMIT = 2048
const OPENING_TRANSFER_LIMIT = 24
const OUTLET_TRANSFER_LIMIT = 48
const OUTLET_PROBE_LIMIT = 2048
const OUTLET_REACH = 32
const OUTLET_FILL_LIMIT = 3
const FLOW_RATE_AT_UNIT_HEAD = 24
const OUTLET_RATE_AT_UNIT_HEAD = 48
const NEIGHBORS: readonly Vec3[] = [...CARDINALS.map(([x, z]): Vec3 => [x, 0, z]), [0, 1, 0], [0, -1, 0]]
const FORWARD_FACES = [[1, 0], [0, 1]] as const

interface Surface { cell: Vec3; volume: number; head: number }
interface PressureWork { visited: Set<number>; rise: number; transfers: number; outlets: number; outletProbes: number }

const pressureRate = (head: number, base: number) => Math.min(WATER_STRENGTH, Math.floor(base * Math.sqrt(head / WATER_STRENGTH)))

/** Balance communicating pools. A negative level represents a barrier or falling water. */
export class WaterPressure {
  private readonly activeConnections = new Set<number>()

  constructor(private readonly level: BlockReader) {}

  equalize(ready: readonly number[], amounts: Map<number, number>) {
    const work: PressureWork = { visited: new Set(), rise: RISE_LIMIT, transfers: OPENING_TRANSFER_LIMIT,
      outlets: OUTLET_TRANSFER_LIMIT, outletProbes: OUTLET_PROBE_LIMIT }
    // Keep checking the connection while water moves at its distant surfaces.
    for (const index of [...this.activeConnections, ...ready]) {
      if (work.visited.size >= CONNECTION_LIMIT) break
      this.activeConnections.delete(index)
      const [x, y, z] = cellCoordinates(index)
      const start = this.level(x, y, z) > 0 ? index : cellIndex(x, y - 1, z)
      if (work.visited.has(start) || (start !== index && this.level(x, y - 1, z) <= 0)) continue
      if (this.balance(start, work, amounts)) this.activeConnections.add(start)
    }
  }

  private balance(start: number, work: PressureWork, amounts: Map<number, number>) {
    const { visited } = work
    visited.add(start)
    const queue = [start]
    const surfaces = new Map<number, Surface | null>()
    const wet = new Map<number, Surface | null>()
    let highest: Surface | undefined
    let lowest: Surface | undefined
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const index = queue[cursor]
      const [x, y, z] = cellCoordinates(index)
      const level = this.level(x, y, z)
      const surface = this.surface(x, y, z, level, surfaces, work)
      wet.set(index, surface)
      if (surface) {
        if (!highest || surface.head > highest.head) highest = surface
        if (!lowest || surface.head < lowest.head) lowest = surface
      }
      for (const [dx, dy, dz] of NEIGHBORS) {
        if (visited.size >= CONNECTION_LIMIT) break
        if (dy > 0 && level < WATER_STRENGTH) continue
        const nx = x + dx, ny = y + dy, nz = z + dz
        const neighbor = this.level(nx, ny, nz)
        if (neighbor <= 0 || (dy < 0 && neighbor < WATER_STRENGTH)) continue
        const key = cellIndex(nx, ny, nz)
        if (visited.has(key)) continue
        visited.add(key)
        queue.push(key)
      }
    }
    if (!highest || !lowest) return false
    const head = highest.head - lowest.head
    const drained = this.flowThroughOutlets(wet, highest, work, amounts)
    const leveled = this.transfer(highest, lowest.cell, WATER_STRENGTH, amounts)
    if (head < WATER_STRENGTH) return leveled || drained
    return this.flowThroughOpenings(wet, Math.max(WATER_STRENGTH, head / 2), work, amounts) || leveled || drained
  }

  /** Charge each wet row from its reservoir, including empty cells at the advancing front. */
  private flowThroughOutlets(wet: Map<number, Surface | null>, highest: Surface, work: PressureWork, amounts: Map<number, number>) {
    let moved = false
    for (const [index, surface] of wet) {
      if (!work.outlets || !work.outletProbes) break
      const [x, y, z] = cellCoordinates(index)
      const pressure = surface ?? highest
      const head = pressure.head - (y + 1) * WATER_STRENGTH
      if (head < WATER_STRENGTH || this.level(x, y, z) < WATER_STRENGTH / 2) continue
      const rate = pressureRate(head, OUTLET_RATE_AT_UNIT_HEAD)
      for (const [dx, dz] of CARDINALS) {
        if (!work.outlets || !work.outletProbes) break
        const next = wet.get(cellIndex(x + dx, y, z + dz))
        if (next && next.head > pressure.head - WATER_STRENGTH) continue
        moved = this.feedOutlet(pressure, x, y, z, dx, dz, rate, work, amounts) || moved
      }
    }
    return moved
  }

  private feedOutlet(pressure: Surface, x: number, y: number, z: number, dx: number, dz: number,
    rate: number, work: PressureWork, amounts: Map<number, number>) {
    let fills = 0
    for (let step = 1; step <= OUTLET_REACH && fills < OUTLET_FILL_LIMIT && work.outlets && work.outletProbes; step++) {
      work.outletProbes--
      const cell: Vec3 = [x + dx * step, y, z + dz * step]
      const volume = this.level(...cell)
      if (volume < 0) break
      if (volume === WATER_STRENGTH) continue
      if (!this.transfer(pressure, cell, rate, amounts)) break
      fills++
      work.outlets--
      if (this.level(...cell) < WATER_STRENGTH || this.level(cell[0], y - 1, cell[2]) === 0) break
    }
    return fills > 0
  }

  /** Each uninterrupted wet row can carry a pressure transfer across its opening. */
  private flowThroughOpenings(wet: Map<number, Surface | null>, headThreshold: number, work: PressureWork, amounts: Map<number, number>) {
    let moved = false
    for (const index of wet.keys()) {
      if (!work.transfers) break
      const [x, y, z] = cellCoordinates(index)
      for (const [dx, dz] of FORWARD_FACES) {
        if (!work.transfers) break
        if (wet.has(cellIndex(x - dx, y, z - dz))) continue
        let highest: Surface | undefined
        let lowest: Surface | undefined
        for (let px = x, pz = z; ; px += dx, pz += dz) {
          const surface = wet.get(cellIndex(px, y, pz))
          if (surface === undefined) break
          if (!surface) continue
          if (!highest || surface.head > highest.head) highest = surface
          if (!lowest || surface.head < lowest.head) lowest = surface
        }
        if (!highest || !lowest) continue
        const head = highest.head - lowest.head
        if (head < headThreshold) continue
        const rate = pressureRate(head, FLOW_RATE_AT_UNIT_HEAD)
        if (this.transfer(highest, lowest.cell, rate, amounts)) {
          moved = true
          work.transfers--
        }
      }
    }
    return moved
  }

  private transfer(high: Surface, destination: Vec3, rate: number, amounts: Map<number, number>) {
    const [x, y, z] = high.cell
    const top = this.level(x, y, z)
    const sourceY = high.volume || top > 0 ? y : y - 1
    const available = sourceY === y ? top : this.level(x, sourceY, z)
    const stored = this.level(...destination)
    if (available <= 0 || stored < 0) return false
    const difference = (sourceY - destination[1]) * WATER_STRENGTH + available - stored
    const volume = Math.min(rate, Math.floor(difference / 2), available, WATER_STRENGTH - stored)
    if (volume <= 0) return false
    this.withdraw(x, sourceY, z, available, volume, amounts)
    amounts.set(cellIndex(...destination), stored + volume)
    return true
  }

  /** Spread a pressure drop across the nearby free surface before lowering one entire cell. */
  private withdraw(x: number, y: number, z: number, available: number, volume: number, amounts: Map<number, number>) {
    const donors = [{ x, z, level: available }]
    for (const [dx, dz] of CARDINALS) {
      const nx = x + dx, nz = z + dz
      const level = this.level(nx, y, nz)
      if (level >= available && this.level(nx, y + 1, nz) === 0) donors.push({ x: nx, z: nz, level })
    }
    for (const [index, donor] of donors.entries()) {
      const share = Math.ceil(volume / (donors.length - index))
      amounts.set(cellIndex(donor.x, y, donor.z), donor.level - share)
      volume -= share
      if (!volume) break
    }
  }

  /** Follow a full shaft upward before a large reservoir consumes the horizontal search budget. */
  private surface(x: number, y: number, z: number, volume: number, cache: Map<number, Surface | null>, work: PressureWork) {
    const checked: number[] = []
    let result: Surface | null = null
    while (volume >= 0) {
      const index = cellIndex(x, y, z)
      const cached = cache.get(index)
      if (cached !== undefined) {
        result = cached
        break
      }
      checked.push(index)
      if (volume < WATER_STRENGTH) {
        result = { cell: [x, y, z], volume, head: y * WATER_STRENGTH + volume }
        break
      }
      const next = this.level(x, y + 1, z)
      if (next < 0 || (next > 0 && !work.rise)) break
      if (next > 0) work.rise--
      volume = next
      y++
    }
    for (const index of checked) cache.set(index, result)
    return result
  }
}
