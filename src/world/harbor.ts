import { Block } from './block-ids'
import { cellIndex } from './grid'
import type { Vec3 } from './grid'
import { harborGate, harborStatue, harborStyle } from './harbor-ornaments'
import { OCEAN_FLOOR, WATERLINE } from './ocean'

export const DOCK_DECK = WATERLINE + 2
export const HARBOR_CEILING = DOCK_DECK + 18
const CHANNEL_FLOOR = WATERLINE - 5
const MIN_DECK_LENGTH = 23

type Surface = (x: number, z: number) => number

export class HarborLayout {
  readonly start: number
  readonly landing: number
  readonly end: number
  readonly edge: number
  readonly channelEdge: number
  readonly torches: Vec3[] = []
  private readonly trim: number
  private readonly accent: number
  private readonly neck: number
  private readonly gate: number
  private readonly span: number
  private readonly entranceHeight: number
  private readonly shape: number
  private readonly ornaments = new Map<number, number>()

  constructor(seed: number, shore: number, readonly boundary: number, surface: Surface, private readonly ramp = false) {
    const { choose, gate, palette } = harborStyle(seed)
    this.neck = 3 + choose(0, 2)
    this.edge = this.neck + 3 + choose(1, 2)
    this.channelEdge = this.edge + 4
    this.shape = choose(2, 3)
    this.start = Math.min(shore - 1, boundary - MIN_DECK_LENGTH)
    this.end = Math.min(boundary, this.start + MIN_DECK_LENGTH + choose(3, 9))
    this.landing = this.end - 8 - choose(6, 3)
    this.gate = this.landing - 4
    this.span = 4 + choose(9, 2)
    this.entranceHeight = Math.min(DOCK_DECK + 5, Math.max(DOCK_DECK, surface(0, this.start)))
    this.trim = palette[0]
    this.accent = palette[2]

    const put = (x: number, y: number, z: number, id: number) => {
      this.ornaments.set(cellIndex(x, y, z), id)
      if (id === Block.DockTorch) this.torches.push([x, y, z])
    }
    harborGate(put, this.gate, this.deck(this.gate), this.span, gate, palette)
    if (gate === 'arcade') harborGate(put, this.gate + 3, this.deck(this.gate + 3), this.span, 'round', palette)

    for (const side of [-1, 1]) {
      for (const z of [this.start + 1, this.landing, this.end - 1]) {
        const x = side * this.deckEdge(z)
        put(x, this.deck(z) + 1, z, this.trim)
        put(x, this.deck(z) + 2, z, Block.DockTorch)
      }
    }
    const statuary = choose(7, 4)
    if (statuary !== 0) {
      const side = choose(8, 2) ? 1 : -1
      const z = this.landing + 3
      const x = side * (Math.min(this.deckEdge(z - 1), this.deckEdge(z), this.deckEdge(z + 1)) - 1)
      harborStatue(put, x, DOCK_DECK, z, statuary === 1, palette)
      if (statuary === 3) harborStatue(put, -x, DOCK_DECK, z, false, palette)
    }
  }

  deck(z: number) { return Math.max(DOCK_DECK, this.entranceHeight - Math.floor((z - this.start) / 2)) }

  deckEdge(z: number) {
    if (z >= this.landing) {
      if (this.shape === 0) return this.edge - Number(z === this.landing || z >= this.end - 1)
      if (this.shape === 1) return this.edge - Number(z < this.landing + 2 || z === this.end) * 2
      return this.edge
    }
    if (z >= this.gate - 1) return this.span + 1
    return this.neck
  }

  /** Keep the berth, approach channel and protected pedestrian headroom free of obstacles. */
  voxel(x: number, y: number, z: number): number | undefined {
    if (z < this.start || z > this.boundary || y < OCEAN_FLOOR || y > HARBOR_CEILING) return
    const side = Math.abs(x)
    if (side > this.channelEdge) return
    if (z > this.end || (z >= this.landing && side > this.deckEdge(z))) {
      if (y >= CHANNEL_FLOOR) return y <= WATERLINE ? Block.Water : Block.Air
      return
    }
    const edge = this.deckEdge(z)
    if (side > edge) return
    const deck = this.deck(z)
    if (y > deck) return this.ornaments.get(cellIndex(x, y, z)) ??
      (this.ramp && side <= 1 && z > this.start && y === deck + 1 && this.deck(z - 1) > deck
        ? Block.StoneStairs + 2 : Block.Air)
    if (y === deck) {
      if (side === edge) return this.trim
      return side > 2 && (z - this.start) % 4 === 0 ? this.accent : Block.Dock
    }
    if (side === edge && ((z - this.start) % 4 === 0 || z === this.end - 1)) return this.trim
  }
}
