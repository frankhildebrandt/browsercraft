import { hashAt, noise } from './noise'
import type { IslandOutline } from './island-outlines'
import { ARCHIPELAGO_CENTERS, atollRadius, submarineShelf } from './submarine-shelf'

type Coast = (u: number, v: number) => number
type Layout = Exclude<IslandOutline, 'wild'>

function box(u: number, v: number, width: number, height: number, corner: number) {
  const x = Math.abs(u) - width + corner, y = Math.abs(v) - height + corner
  return corner - Math.hypot(Math.max(x, 0), Math.max(y, 0)) - Math.min(0, Math.max(x, y))
}

function arm(u: number, v: number, x: number, y: number, radius: number) {
  const along = Math.max(0, Math.min(1, (u * x + v * y) / (x * x + y * y)))
  return radius - Math.hypot(u - x * along, v - y * along)
}

function coastline(layout: Layout, a: number, b: number): Coast {
  switch (layout) {
    case 'tee': return (u, v) => Math.max(box(u - 4 * a, v + 60, 90 + 8 * a, 28 + 4 * b, 13),
      box(u, v - 12, 29 + 4 * a, 79 + 8 * b, 11))
    case 'elbow': return (u, v) => Math.max(box(u + 18, v + 24, 31 + 5 * a, 73 + 6 * b, 13),
      box(u - 22, v - 30, 66 + 7 * b, 40 + 4 * a, 13))
    case 'atoll': return (u, v) => {
      const radius = atollRadius(u, v, a)
      return Math.min(66 + 4 * b - radius, radius - (20 + 5 * a))
    }
    case 'strip': return (u, v) => box(u, v, 27 + 5 * a, 96 + 9 * b, 19)
    case 'rectangle': return (u, v) => box(u, v, 89 + 7 * a, 43 + 7 * b, 12)
    case 'square': return (u, v) => box(u, v, 67 + 10 * a, 67 + 10 * a, 11 + 6 * b)
    case 'horseshoe': return (u, v) => Math.max(box(u, v - 37, 77 + 5 * a, 35 + 3 * b, 15),
      box(Math.abs(u) - 52, v + 17, 25 + 4 * b, 70 + 5 * a, 15))
    case 'cross': return (u, v) => Math.max(box(u, v, 31 + 6 * a, 92 + 9 * b, 13),
      box(u, v, 89 + 8 * a, 30 + 4 * b, 14))
    case 'crescent': return (u, v) => Math.min(76 + 5 * a - Math.hypot(u + 29, v),
      Math.hypot(u - 52 - 6 * b, (v + 16) * .86) - (49 + 4 * b))
    case 'diamond': return (u, v) => 65 * (1 - Math.abs(u) / (73 + 9 * a) - Math.abs(v) / (96 + 10 * b))
    case 'twin': return (u, v) => Math.max(55 + 6 * a - Math.hypot(u + 39, v - 8),
      54 + 7 * b - Math.hypot(u - 38, v + 10), box(u, v, 49, 27 + 3 * b, 10))
    case 'fork': return (u, v) => Math.max(arm(u, v, -54 - 10 * a, -67, 27),
      arm(u, v, 53 + 10 * b, -65, 28), arm(u, v, 0, 76 + 6 * a, 30))
    case 'oval': return (u, v) => 60 * (1 - Math.hypot(u / (90 + 10 * a), v / (60 + 10 * b)))
    case 'archipelago': {
      const [main, west, east] = ARCHIPELAGO_CENTERS
      return (u, v) => Math.max(52 + 5 * a - Math.hypot(u - main[0], v - main[1]),
        26 + 4 * b - Math.hypot(u - west[0], v - west[1]), 25 + 4 * a - Math.hypot(u - east[0], v - east[1]))
    }
  }
}

/** Seeded coastal distances are positive inland and negative offshore. */
export class IslandSilhouette {
  private readonly coast: Coast
  private readonly cos: number
  private readonly sin: number
  private readonly mirror: number
  private readonly stretch: number

  constructor(private readonly layout: Layout, private readonly seed: number, private readonly scale: number) {
    const heading = hashAt(0, 611, 0, seed)
    // Keep the archipelago's smaller islands on the opposite side from the south pier.
    const rotation = layout === 'archipelago' ? (heading - .5) * Math.PI * .4 : heading * Math.PI * 2
    this.cos = Math.cos(rotation)
    this.sin = Math.sin(rotation)
    this.mirror = hashAt(1, 611, 0, seed) > .5 ? 1 : -1
    this.stretch = hashAt(2, 611, 0, seed)
    this.coast = coastline(layout, this.stretch, hashAt(3, 611, 0, seed))
  }

  offshoreShelf(x: number, z: number) {
    const u = (x * this.cos + z * this.sin) / this.scale * this.mirror
    const v = (-x * this.sin + z * this.cos) / this.scale
    return submarineShelf(this.layout, u, v, this.stretch)
  }

  islets(): [number, number][] {
    if (this.layout !== 'archipelago') return []
    return ARCHIPELAGO_CENTERS.map(([x, z]) => {
      const u = x * this.mirror
      return [(u * this.cos - z * this.sin) * this.scale, (u * this.sin + z * this.cos) * this.scale]
    })
  }

  distance(x: number, z: number) {
    const u = (x * this.cos + z * this.sin) / this.scale * this.mirror
    const v = (-x * this.sin + z * this.cos) / this.scale
    const warpedU = u + (noise(u / 27, v / 27, this.seed + 47) - .5) * 10
    const warpedV = v + (noise(u / 24, v / 24, this.seed + 49) - .5) * 10
    const headland = Math.max(this.coast(warpedU, warpedV), 25 - Math.hypot(u, v))
    const detail = (noise(x / 14, z / 14, this.seed + 51) - .5) * 5
    return Math.min(115 * this.scale - Math.hypot(x, z), headland * this.scale + detail)
  }

  /** Keep biome landmarks away from channels, lagoons and the starter clearing. */
  landmark(longitude: number, latitude: number): [number, number] {
    const desiredX = longitude * 106, desiredZ = latitude * 106
    let best: [number, number] = [desiredX, desiredZ]
    let score = Infinity
    for (let v = -96; v <= 96; v += 8) {
      for (let u = -96; u <= 96; u += 8) {
        if (Math.hypot(u, v) < 32) continue
        const distance = (u - desiredX) ** 2 + (v - desiredZ) ** 2
        if (distance >= score) continue
        const x = (u * this.mirror * this.cos - v * this.sin) * this.scale
        const z = (u * this.mirror * this.sin + v * this.cos) * this.scale
        if (this.distance(x, z) < Math.min(31, 19 * this.scale)) continue
        best = [u, v]
        score = distance
      }
    }
    const u = best[0] * this.mirror, v = best[1]
    return [(u * this.cos - v * this.sin) * this.scale, (u * this.sin + v * this.cos) * this.scale]
  }
}
