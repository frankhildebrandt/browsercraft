import { Block } from '../../block-ids'
import type { PrefabBuilder } from '../island/prefab-builder'

/** Eight-sided hollow masonry, with a continuous silhouette across sloped facets. */
export function drum(p: PrefabBuilder, x: number, z: number, y: number, radius: number, height: number, block: number) {
  const cut = Math.floor(radius * .54)
  for (let dz = -radius; dz <= radius; dz++) {
    const w = radius - Math.max(0, Math.abs(dz) - radius + cut)
    if (Math.abs(dz) === radius) p.box(x - w, y, z + dz, x + w, y + height - 1, z + dz, block)
    else for (const side of [-1, 1]) p.box(x + side * w, y, z + dz, x + side * w, y + height - 1, z + dz, block)
  }
}

/** A blade broad at the shoulder, swept out at the knee and pulled inward to a single tip. */
export function blade(p: PrefabBuilder, x: number, y: number, z: number, h: number, w: number,
  sweep: number, block: number = Block.BlackfrostIron) {
  let previous = x
  for (let k = 0; k < h; k++) {
    const t = k / Math.max(1, h - 1)
    const r = Math.floor(w * (1 - t) ** .86)
    const spine = x + Math.round(sweep * (Math.sin(Math.PI * t) * .65 + t * .54))
    const thickness = Math.floor(r * .55)
    p.box(Math.min(previous, spine) - r, y + k, z - thickness, Math.max(previous, spine) + r, y + k, z + thickness, block)
    previous = spine
    if (r > 1) p.cell(spine, y + k, z + thickness, block === Block.BlackfrostIron ? Block.BlueSlate : Block.Rimeglass)
  }
}

/** Paired cheek plates, forked horns and cyan eyes set into a monumental gate pier. */
export function sentinel(p: PrefabBuilder, x: number, y: number, z: number, h: number) {
  const w = Math.max(4, Math.floor(h / 8))
  drum(p, x, z, y, w + 2, h - 9, Block.BlackfrostIron)
  const face = z + w + 2
  for (let row = 0; row <= 12; row++) {
    const half = Math.min(w, 1 + Math.floor(row * .48))
    p.box(x - half, y + h - 24 + row, face, x + half, y + h - 24 + row, face + 1, Block.BlueSlate)
    if (row <= 6) p.box(x - Math.floor(half / 2), y + h - 24 + row, face + 2,
      x + Math.floor(half / 2), y + h - 24 + row, face + 2, Block.Rimeglass)
  }
  for (const side of [-1, 1]) {
    blade(p, x + side * (w - 1), y + h - 13, z, Math.floor(h * .60), 3, side * 6)
    for (let i = 1; i <= w; i++) {
      const level = y + h - 17 + Math.floor(i / 2)
      p.cell(x + side * i, level, face + 2, Block.Rimeglass)
      p.cell(x + side * i, level + 1, face + 2, Block.BlackfrostIron)
    }
  }
  p.cell(x, y + h - 16, face + 2, Block.FrostBeacon)
}

/** The bay remains open up to its pointed arch. */
export function arch(p: PrefabBuilder, x: number, y: number, z: number, radius: number, spring: number) {
  for (const side of [-1, 1]) {
    p.box(x + side * radius, y, z - 1, x + side * (radius + 2), y + spring, z + 1, Block.BlackfrostIron)
    for (let n = 1; n <= radius; n++) {
      const level = spring + Math.round(n * 1.35)
      p.box(x + side * (radius - n), y + level - 2, z - 1, x + side * (radius - n + 2), y + level + 1, z + 1, Block.BlueSlate)
    }
  }
  p.cell(x, y + spring + Math.round(radius * 1.35), z + 2, Block.FrostBeacon)
}
