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
  private readonly silhouette?: IslandSilhouette

  constructor(private readonly seed: number, width = WIDTH, outline: IslandOutline = 'wild') {
    const choice = (n: number) => hashAt(n, 47, 0, seed)
    this.scale = width / WIDTH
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
    if (this.silhouette) return this.silhouette.landmark(longitude, latitude)
    const u = longitude * this.longitudinal
    const v = latitude * this.transverse
    return [u * this.cos - v * this.sin, u * this.sin + v * this.cos]
  }

  offshoreShelf(x: number, z: number) { return this.silhouette?.offshoreShelf(x, z) ?? 0 }

  inlandDistance(x: number, z: number) {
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
