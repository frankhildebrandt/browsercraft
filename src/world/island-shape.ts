import { hashAt, noise } from './noise'
import { WIDTH } from './grid'
import type { IslandOutline } from './island-outlines'
import { IslandSilhouette } from './island-silhouette'

/** A rotated, irregular outline surrounded by deep water on every chunk edge. */
export class IslandShape {
  private readonly longitudinal: number
  private readonly transverse: number
  private readonly sin: number
  private readonly cos: number
  private readonly style: number
  private readonly phase: number
  readonly scale: number
  private readonly stretchX: number
  private readonly stretchZ: number
  private readonly silhouette?: IslandSilhouette

  constructor(private readonly seed: number, readonly width = WIDTH, outline: IslandOutline = 'wild', readonly depth = width) {
    const choice = (n: number) => hashAt(n, 47, 0, seed)
    const shortSide = Math.min(width, depth)
    this.scale = shortSide / WIDTH
    this.stretchX = width / shortSide
    this.stretchZ = depth / shortSide
    if (outline !== 'wild') this.silhouette = new IslandSilhouette(outline, seed, this.scale)
    this.longitudinal = (60 + choice(1) * 49) * this.scale
    this.transverse = this.longitudinal * (.59 + choice(2) * .40)
    const rotation = choice(3) * Math.PI
    this.sin = Math.sin(rotation)
    this.cos = Math.cos(rotation)
    this.style = Math.floor(choice(4) * 3)
    this.phase = choice(5) * Math.PI * 2
  }

  point(longitude: number, latitude: number): [number, number] {
    if (this.silhouette) {
      const [x, z] = this.silhouette.landmark(longitude, latitude)
      return [x * this.stretchX, z * this.stretchZ]
    }
    const u = longitude * this.longitudinal
    const v = latitude * this.transverse
    return [(u * this.cos - v * this.sin) * this.stretchX, (u * this.sin + v * this.cos) * this.stretchZ]
  }

  offshoreShelf(x: number, z: number) { return this.silhouette?.offshoreShelf(x / this.stretchX, z / this.stretchZ) ?? 0 }

  islets(): [number, number][] {
    return this.silhouette?.islets().map(([x, z]) => [x * this.stretchX, z * this.stretchZ]) ?? []
  }

  inlandDistance(x: number, z: number) {
    x /= this.stretchX
    z /= this.stretchZ
    if (this.silhouette) return this.silhouette.distance(x, z)
    const u = (x * this.cos + z * this.sin) / this.longitudinal
    const v = (-x * this.sin + z * this.cos) / this.transverse
    const radius = Math.hypot(u, v)
    const angle = Math.atan2(v, u) + this.phase
    const shore = Math.min(1, Math.max(0, (radius - .38) * 1.85))
    const lobes = Math.sin(angle * (3 + this.style)) * (this.style === 0 ? 9 : 5) + Math.sin(angle * 7) * 2.4
    const bay = this.style === 1 ? Math.max(0, Math.cos(angle)) ** 7 * 21 : 0
    const detail = (noise(x / 18, z / 18, this.seed + 47) - .5) * 10
    return Math.min(this.transverse * (1 - radius) + (lobes * this.scale + detail - bay * this.scale) * shore,
      118 * this.scale - Math.hypot(x, z))
  }
}
