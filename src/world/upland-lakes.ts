import type { IslandBiome } from './biomes'
import { islandMin } from './grid'
import { hashAt } from './noise'
import { WATERLINE } from './ocean'

type Height = (x: number, z: number) => number
const highlands = new Set<IslandBiome>(['alpen', 'smaragdtal', 'kristallhochland', 'frostfjord', 'zedernhochland', 'marmorkarst',
  'mondseen', 'sonnengeoden', 'nebelterrassen', 'reifgrat', 'nordwerk'])
const wet = new Set<IslandBiome>(['temperate', 'regenwald', 'nebelwald', 'mammutwald', 'nadelwald', 'herbstwald', 'birkenhain',
  'winterlande', 'ebenholzdschungel', 'mediterran', 'klippen', 'sporendelta', 'wurzelwildnis', 'daemmerhain'])
const directions = Array.from({ length: 12 }, (_, i) => {
  const angle = i * Math.PI / 6
  return [Math.cos(angle), Math.sin(angle)] as const
})

export class UplandLake {
  readonly reach: number

  constructor(readonly x: number, readonly z: number, readonly level: number, readonly rx: number, readonly rz: number,
    readonly depth: number, private readonly phase: number) {
    this.reach = Math.ceil(Math.max(rx, rz) * 1.43)
  }

  private distance(x: number, z: number) {
    const u = (x - this.x) / this.rx, v = (z - this.z) / this.rz
    const lobe = Math.sin(u * 3 + this.phase) * Math.sin(v * 4 - this.phase) * .075
    return Math.hypot(u, v) * (1 + lobe)
  }

  covers(x: number, z: number) { return this.near(x, z) && this.distance(x, z) <= 1 }

  proximity(x: number, z: number, range: number) {
    if (Math.abs(x - this.x) > this.rx * range * 1.09 || Math.abs(z - this.z) > this.rz * range * 1.09) return Infinity
    return this.distance(x, z)
  }

  onShore(x: number, z: number) { return this.near(x, z) && this.distance(x, z) <= 1.3 }

  private near(x: number, z: number) {
    return Math.abs(x - this.x) <= this.reach && Math.abs(z - this.z) <= this.reach
  }

  terrain(x: number, z: number, natural: number) {
    if (!this.near(x, z)) return natural
    const distance = this.distance(x, z)
    if (distance <= 1) return this.level - 1 - Math.floor(this.depth * (1 - distance ** 2))
    if (distance >= 1.32) return natural
    const fade = Math.max(0, (distance - 1.12) / .20)
    const bank = this.level + (distance < 1.12 ? 0 : 2)
    return Math.round(bank + (natural - bank) * fade * fade * (3 - 2 * fade))
  }
}

export function placeUplandLakes(seed: number, width: number, biome: IslandBiome, surface: Height, depth = width,
  reserved?: (x: number, z: number, reach: number) => boolean): UplandLake[] {
  const highland = highlands.has(biome)
  const spring = biome === 'grauweite'
  if (!highland && !spring && (!wet.has(biome) || hashAt(0, 505, 0, seed) > .55)) return []
  const lakes: UplandLake[] = []
  const span = Math.min(width, depth)
  const target = span >= 3072 ? Math.min(8, Math.ceil(span / 1400)) : biome === 'mondseen' && width >= 512 || width >= 1024 && hashAt(0, 506, 0, seed) > .68 ? 2 : 1
  const attempts = biome === 'alpen' ? 320 : spring ? 250 : 100
  for (let i = 0; i < attempts && lakes.length < target; i++) {
    const x = Math.floor((hashAt(i, 507, 0, seed) - .5) * width * .86)
    const z = Math.floor((hashAt(i, 508, 0, seed) - .5) * depth * .86)
    const rx = Math.floor((spring ? 9 : 12) + Math.min(16, span / 86) * hashAt(i, 509, 0, seed))
    const rz = Math.floor(rx * (.72 + hashAt(i, 510, 0, seed) * .49))
    const reach = Math.ceil(Math.max(rx, rz) * 1.43)
    if (x - reach <= islandMin(width) || x + reach >= islandMin(width) + width ||
      z - reach <= islandMin(depth) || z + reach >= islandMin(depth) + depth ||
      Math.hypot(x, z) < reach + 32 || (Math.abs(x) < reach + 18 && z > 0)) continue
    if (lakes.some(lake => Math.hypot(lake.x - x, lake.z - z) <= lake.reach + reach + 12)) continue
    if (reserved?.(x, z, reach)) continue
    const center = surface(x, z)
    if (center < WATERLINE + (highland ? 16 : spring ? 7 : 9)) continue
    const rim = directions.map(([dx, dz]) => surface(Math.round(x + dx * rx * 1.15), Math.round(z + dz * rz * 1.15)))
      .sort((a, b) => a - b)
    if (rim[0] < WATERLINE + 5 || rim[10] - rim[1] > (biome === 'alpen' ? 36 : 22)) continue
    const level = Math.min(center, rim[3] + 1) - 1
    if (level < WATERLINE + (highland ? 14 : 7) || center - level > 13) continue
    const basinDepth = 4 + Math.floor(hashAt(i, 511, 0, seed) * (highland ? 10 : spring ? 5 : 7))
    lakes.push(new UplandLake(x, z, level, rx, rz, basinDepth, hashAt(i, 512, 0, seed) * Math.PI * 2))
  }
  return lakes
}
