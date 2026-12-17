import type { IslandBiome } from '../../biomes'
import type { ExpeditionDensity } from '../../expedition-density'
import type { IslandShape } from 'slop3.js/terrain/islands'
import { WATERLINE } from '../../ocean'
import { hashAt, noise } from '../../noise'

const snowBiomes: readonly IslandBiome[] = ['winterlande', 'frostfjord', 'reifgrat', 'nordwerk']
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const east = [1, 0, -1, 0], south = [0, 1, 0, -1]

/** The keep crowns the upper saddle. Three flights gain height between level gate courts. */
export class CitadelRidge {
  readonly front: number
  readonly back: number
  readonly keep: number
  readonly rise: number
  private readonly dx: number
  private readonly dz: number
  private readonly crags: { u: number; v: number; radius: number; height: number }[] = []

  constructor(readonly x: number, readonly z: number, readonly base: number, readonly rotation: number,
    readonly width: number, readonly length: number, readonly height: number, private readonly seed: number) {
    this.front = length / 2 - 1
    this.back = -length / 2
    this.keep = -Math.floor(length * .21)
    this.rise = Math.floor(height * .23)
    this.dx = east[rotation]
    this.dz = south[rotation]
    for (const sign of [-1, 1]) for (let i = 0; i < 5; i++) {
      const roll = (tag: number) => hashAt(sign, tag, i, seed)
      this.crags.push({ u: sign * (width / 2 + 42 + 62 * roll(5110)),
        v: length * ((i + .5 * roll(5111)) / 5 - .46),
        radius: 38 + 33 * roll(5112), height: 42 + 55 * roll(5113) })
    }
  }

  grade(z: number) {
    const fromGate = (this.front - z) / this.length
    return Math.round(this.rise * (.26 * clamp((fromGate - .055) / .105) +
      .28 * clamp((fromGate - .235) / .11) + .46 * clamp((fromGate - .40) / .15)))
  }

  /** Join the summit terraces to undisturbed terrain with crags and a gentler southern approach. */
  surface(x: number, z: number, natural: number) {
    const wx = x - this.x, wz = z - this.z
    const u = this.dx * wx + this.dz * wz, v = this.dx * wz - this.dz * wx
    const outsideX = Math.max(0, Math.abs(u) - this.width / 2)
    const outsideZ = Math.max(0, v - this.front, this.back - v)
    if (outsideX > 240 || outsideZ > 240) return natural
    const distance = Math.hypot(outsideX, outsideZ)
    if (distance > 240) return natural
    const shelf = this.base + this.grade(v) - 1
    if (distance === 0) return shelf
    if (natural <= WATERLINE) return natural
    const pass = clamp((v - this.front) / 18) * clamp((48 - Math.abs(u)) / 24)
    const rock = noise(x / 60, z / 60, this.seed)
    const shoulder = 112 + 75 * rock + pass * (128 - 75 * rock)
    const t = clamp(distance / shoulder)
    const blend = t * t * (3 - 2 * t)
    const spur = (1 - pass) * (rock - .35) * 45 * Math.sin(t * Math.PI) ** 2
    let horn = 0
    for (const crag of this.crags) {
      const a = Math.abs(u - crag.u), b = Math.abs(v - crag.v)
      const facet = Math.max(a * .78 + b * .42, b + a * .20) / crag.radius
      horn = Math.max(horn, crag.height * (1 - facet))
    }
    const uplift = (shelf - natural) * (1 - blend) + spur + horn * clamp(distance / 28)
    return Math.round(natural + uplift * clamp((natural - WATERLINE) / 18) * clamp((Math.hypot(x, z) - 60) / 90))
  }
}

export function chooseCitadelRidge(biome: IslandBiome, density: ExpeditionDensity, outline: IslandShape,
  seed: number, ground: (x: number, z: number) => number) {
  if (!snowBiomes.includes(biome) || (density !== 'reich' && density !== 'normal') ||
    Math.max(outline.width, outline.depth) < 1024 || (density === 'normal' && hashAt(0, 5100, 0, seed) > .27)) return
  // Look for a high inland shoulder with room for the summit and its approaches on all sides.
  const roll = (i: number, tag: number) => hashAt(i, tag, 0, seed)
  const span = Math.min(outline.width, outline.depth)
  const scale = clamp((span - 512) / 1536)
  const width = 256 + 32 * Math.floor(roll(0, 5101) * (1 + Math.floor(8 * scale)))
  const length = 512 + 64 * Math.floor(roll(0, 5102) * (1 + Math.floor(8 * scale)))
  const height = 128 + 16 * Math.floor(roll(0, 5103) * 9)
  let best: CitadelRidge | undefined, bestScore = -Infinity
  for (let i = 0; i < 220; i++) {
    const x = Math.round((roll(i, 5104) - .5) * outline.width * .78)
    const z = Math.round((roll(i, 5105) - .5) * outline.depth * .78)
    const turn = Math.floor(roll(i, 5106) * 4)
    const hx = (turn % 2 ? length : width) / 2, hz = (turn % 2 ? width : length) / 2
    if (Math.abs(x) < hx + 180 && Math.abs(z) < hz + 180) continue
    if (Math.abs(x) < hx + 50 && z + hz > 0) continue
    if ([[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz], [0, 0], [0, hz], [0, -hz], [hx, 0], [-hx, 0]]
      .some(([dx, dz]) => outline.inlandDistance(x + dx, z + dz) < 38)) continue
    const peak = ground(x, z)
    const score = peak + 5 * roll(i, 5107)
    if (score <= bestScore) continue
    bestScore = score
    best = new CitadelRidge(x, z, Math.max(92, peak + 62), turn, width, length, height, seed)
  }
  return best
}
