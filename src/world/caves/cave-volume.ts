import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import { noise } from '../noise'
import type { VoxelBrush } from '../prefabs/voxel-brush'

export type CaveRoof = (x: number, z: number) => number

/** An irregular chamber or short segment of a continuous cave passage. */
export class CaveVolume {
  constructor(readonly center: Vec3, readonly radii: Vec3, private readonly seed: number,
    readonly floor = -Infinity, readonly liquid?: { readonly block: number; readonly level: number }) {}

  get minX() { return Math.floor(this.center[0] - this.radii[0] - 1) }
  get maxX() { return Math.ceil(this.center[0] + this.radii[0] + 1) }
  get minZ() { return Math.floor(this.center[2] - this.radii[2] - 1) }
  get maxZ() { return Math.ceil(this.center[2] + this.radii[2] + 1) }

  stamp(brush: VoxelBrush, roof: CaveRoof, wet = false) {
    if (wet && !this.liquid) return
    const [cx, cy, cz] = this.center, [rx, ry, rz] = this.radii
    const fill = wet ? this.liquid!.block : Block.Air
    for (let z = Math.max(this.minZ, brush.minZ); z <= Math.min(this.maxZ, brush.maxZ); z++) {
      for (let x = Math.max(this.minX, brush.minX); x <= Math.min(this.maxX, brush.maxX); x++) {
        const horizontal = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2
        if (horizontal <= -.12) continue
        const edge = horizontal + (noise(x / 4, z / 4, this.seed) - .5) * .20
        if (edge <= 0) continue
        const reach = Math.sqrt(edge) * ry
        const bottom = Math.max(this.floor, Math.ceil(cy - reach))
        const top = Math.min(Math.floor(cy + reach), roof(x, z), wet ? this.liquid!.level : Infinity)
        if (top >= bottom) brush.fill([x, bottom, z], [x, top, z], fill)
      }
    }
  }
}

/** Sweep overlapping pockets along a gentle bend so that a passage stays continuous at chunk edges. */
export function caveTube(start: Vec3, end: Vec3, seed: number, bend: number, width = 3) {
  const [x, y, z] = start
  const dx = end[0] - x, dy = end[1] - y, dz = end[2] - z
  const distance = Math.hypot(dx, dz) || 1
  const count = Math.ceil(Math.hypot(dx, dy, dz) / 2.25)
  const radii: Vec3 = [width, width + .35, width]
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = count ? i / count : 0
    const offset = Math.sin(Math.PI * t) * bend
    return new CaveVolume([x + dx * t - dz / distance * offset, y + dy * t, z + dz * t + dx / distance * offset], radii, seed)
  })
}
