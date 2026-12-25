import { blocks } from '../../../blocks/catalog'
import { architectureDirections } from '../../../blocks/geometry'
import { Block } from '../../block-ids'
import type { Vec3 } from '../../grid'
import { hashAt } from '../../noise'
import type { IslandPrefab } from '../island/island-prefab'
import type { TerrainHeight } from '../island/prefab-builder'

/** A floor tile that can become a hatch, with the sides on which somebody may climb out. */
export interface HatchSite { readonly at: Vec3; readonly exits: readonly number[] }

const MOST_SITES = 4
const ROOM_HEIGHT = 9
const HIGHEST_FLOOR = 4
const DEEPEST = 8
/** Quarters beyond this footprint take too long to search for a hidden corner. */
const LARGEST_HOUSE = 72
const UNTOUCHED = -1
const cellar = Array.from({ length: DEEPEST }, (_, i) => i + 1)
const ring = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dz => [dx, dz] as const))

/** Unpack the storeys around the ground floor of one finished building without generating its chunks. */
class Rooms {
  private readonly low: number
  private readonly high: number
  private readonly width: number
  private readonly depth: number
  private readonly cells: Int32Array

  constructor(private readonly house: IslandPrefab, private readonly surface: TerrainHeight) {
    this.low = house.y - DEEPEST - 2
    this.high = house.y + HIGHEST_FLOOR + ROOM_HEIGHT + 3
    this.width = house.maxX - house.minX + 1
    this.depth = house.maxZ - house.minZ + 1
    this.cells = new Int32Array(this.width * this.depth * (this.high - this.low + 1)).fill(UNTOUCHED)
    for (const [a, b, block] of house.volumes) this.fill(a, b, block)
  }

  private fill(a: Vec3, b: Vec3, block: number) {
    const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])]
    for (let y = Math.max(this.low, Math.min(a[1], b[1])); y <= Math.min(this.high, Math.max(a[1], b[1])); y++) {
      for (let z = Math.min(a[2], b[2]); z <= Math.max(a[2], b[2]); z++) {
        const row = this.address(x0, y, z)
        this.cells.fill(block, row, row + x1 - x0 + 1)
      }
    }
  }

  private address(x: number, y: number, z: number) {
    return x - this.house.minX + this.width * (z - this.house.minZ + this.depth * (y - this.low))
  }

  private read(x: number, y: number, z: number) {
    const { minX, maxX, minZ, maxZ } = this.house
    if (x < minX || x > maxX || z < minZ || z > maxZ || y < this.low || y > this.high) return UNTOUCHED
    return this.cells[this.address(x, y, z)]
  }

  private open(x: number, y: number, z: number) {
    const block = this.read(x, y, z)
    return block === Block.Air || (block === UNTOUCHED && y > this.surface(x, z))
  }

  private tile(x: number, y: number, z: number) {
    const type = blocks[Math.max(Block.Air, this.read(x, y, z))]
    return Boolean(type?.solid && type.occludes)
  }

  walkable(x: number, y: number, z: number) {
    return this.tile(x, y, z) && this.open(x, y + 1, z) && this.open(x, y + 2, z)
  }

  roofed(x: number, y: number, z: number) {
    return Array.from({ length: ROOM_HEIGHT }, (_, i) => y + 3 + i).some(level => blocks[Math.max(Block.Air, this.read(x, level, z))]?.solid)
  }

  /** A shaft stays hidden if it only crosses soil and solid foundations, never a cellar or the space below a raised floor. */
  grounded(x: number, y: number, z: number) {
    return ring.every(([dx, dz]) => {
      const ground = this.surface(x + dx, z + dz)
      return ground >= y - DEEPEST && cellar.every(depth => y - depth > ground
        ? this.tile(x + dx, y - depth, z + dz) : this.read(x + dx, y - depth, z + dz) !== Block.Air)
    })
  }
}

/** Pick a few roofed floor tiles in a repeatable random order. */
export function hatchSites(house: IslandPrefab, surface: TerrainHeight): HatchSite[] {
  if (Math.max(house.maxX - house.minX, house.maxZ - house.minZ) > LARGEST_HOUSE) return []
  const rooms = new Rooms(house, surface)
  const tiles: Vec3[] = []
  for (let x = house.minX + 1; x < house.maxX; x++) for (let z = house.minZ + 1; z < house.maxZ; z++) {
    for (let y = house.y - 1; y <= house.y + HIGHEST_FLOOR; y++) tiles.push([x, y, z])
  }
  const rank = ([x, y, z]: Vec3) => hashAt(x, y, z, house.seed ^ 0x5ec3)
  const sites: HatchSite[] = []
  for (const at of tiles.sort((a, b) => rank(a) - rank(b))) {
    if (!rooms.walkable(...at) || !rooms.roofed(...at) || !rooms.grounded(...at)) continue
    const exits = [0, 1, 2, 3].filter(side => {
      const [dx, dz] = architectureDirections[side]
      return rooms.walkable(at[0] + dx, at[1], at[2] + dz)
    })
    if (exits.length >= 2) sites.push({ at, exits })
    if (sites.length === MOST_SITES) break
  }
  return sites
}
