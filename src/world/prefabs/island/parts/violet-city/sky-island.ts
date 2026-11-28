import { Block } from '../../../../block-ids'
import { WATERLINE } from '../../../../ocean'
import type { IslandPrefab } from '../../island-prefab'

/** Sample the ground under the city and raise the lowest floating shards above the landscape. */
export function skyDeckHeight(half: number, x: number, z: number, lift: number, surface: (x: number, z: number) => number) {
  let peak = WATERLINE
  for (let dz = -half; dz <= half; dz += 16) {
    const reach = Math.floor(Math.sqrt(half * half - dz * dz))
    for (let dx = -reach; dx <= reach; dx += 16) peak = Math.max(peak, surface(x + dx, z + dz))
  }
  return peak + 55 + Math.floor(lift * 20)
}

export function skyIsland(p: IslandPrefab, half: number, depth: number) {
  for (let z = -depth; z < depth; z++) {
    const r = Math.min(half, Math.round(half * Math.sqrt(1 - ((z + .5) / depth) ** 2)))
    p.box(-r, 0, z, r - 1, 0, z, Block.MarbleTiles)
    p.box(-r, -3, z, r - 1, -1, z, Block.Limestone)
    p.box(-r, -2, z, r - 1, -2, z, Block.VioletTuff)
    if (r > 6) p.box(4 - r, -7, z, r - 5, -4, z, Block.BasaltBricks)
  }
  // Interlocking fragments hang at different depths along the visible rim and below the core.
  for (let ring = 1; ring <= 4; ring++) {
    const count = Math.round(ring * half / 13)
    for (let n = 0; n < count; n++) {
      const angle = 2 * Math.PI * (n + p.roll(8900 + ring, n) * .65) / count
      const radius = half * (ring - .38 - .38 * p.roll(8910 + ring, n)) / 4
      const x = Math.round(Math.cos(angle) * radius), z = Math.round(Math.sin(angle) * radius * depth / half)
      const w = Math.min(Math.floor(half - radius) - 2, 9 + Math.floor(p.roll(8920 + ring, n) * 14))
      const drop = 13 + Math.round(22 * p.roll(8930 + ring, n) + (4 - ring) * 3)
      for (let d = 0; d < drop; d += 3) {
        const r = Math.max(1, Math.round(w * (1 - d / drop)))
        const drift = Math.round(Math.sin(angle) * d * .17)
        const stone = d > drop - 8 && n % 4 === 0 ? Block.Amethyst : d < 6 ? Block.Shale : Block.VioletTuff
        p.box(x + drift - r, -9 - d, z - Math.ceil(r * .53), x + drift + r, -7 - d, z + Math.ceil(r * .53), stone)
        p.box(x + drift - Math.ceil(r * .56), -9 - d, z - r, x + drift + Math.ceil(r * .56), -7 - d, z + r, stone)
      }
    }
  }
}
