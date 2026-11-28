import { Block } from '../../block-ids'
import type { PrefabBuilder } from '../island/prefab-builder'

/** A sealed, chamfered vault. Each course of the ceiling springs from the side walls. */
export function chamber(p: PrefabBuilder, w: number, l: number, h: number) {
  for (let z = -l; z <= l; z++) {
    const cut = Math.max(0, Math.abs(z) - l + Math.min(5, Math.floor(w / 3)))
    const side = w - cut
    p.box(-side, -2, z, side, h, z, Block.AmethystVault)
    p.box(-side, 0, z, side, 0, z, Block.SlateAshlar)
    if (Math.abs(z) === l) continue
    p.box(1 - side, 1, z, side - 1, h - 5, z, Block.Air)
    for (let i = 1; i <= 4; i++) p.box(i + 1 - side, h - 5 + i, z, side - i - 1, h - 5 + i, z, Block.Air)
  }
}

/** A pointed rib with clustered piers and a carved stone where the two arms meet. */
export function arch(p: PrefabBuilder, z: number, radius: number, spring: number) {
  for (const side of [-1, 1]) {
    p.box(side * radius, 1, z, side * radius, spring, z, Block.ArcadePier)
    p.cell(side * radius, spring, z, Block.OssuaryRelief)
    for (let i = 1; i < radius; i++) {
      p.box(side * (radius - i), spring + i - 1, z, side * (radius - i), spring + i, z, Block.MoonIvory)
    }
  }
  p.cell(0, spring + radius - 1, z, Block.SkullKeystone)
}

/** Hang a warm lamp low enough to light the walkway. */
export function pendant(p: PrefabBuilder, x: number, y: number, z: number, top: number) {
  p.box(x, y + 1, z, x, top, z, Block.IronFence)
  p.cell(x, y, z, Block.CopperLantern)
}

/** A sagging valance and a pointed standard frame each bay. */
export function drapery(p: PrefabBuilder, x: number, z: number, y: number) {
  for (let dx = -3; dx <= 3; dx++) {
    const level = y + Math.floor(Math.abs(dx) / 2)
    p.box(x + dx, level, z, x + dx, level + 1, z, Block.MortuarySilk)
  }
  p.box(x + 3, y - 3, z, x + 3, y, z, Block.MortuarySilk)
}

export function gallery(p: PrefabBuilder, length: number) {
  p.box(-5, -1, 0, 5, 10, length, Block.AmethystVault)
  p.box(-4, 1, 0, 4, 7, length, Block.Air)
  p.box(-2, 8, 0, 2, 9, length, Block.Air)
  p.box(-3, 0, 0, 3, 0, length, Block.SlateAshlar)
  for (let z = 7; z < length - 2; z += 13) {
    arch(p, z, 4, 5)
    p.cell(-3, 3, z, Block.CopperLantern)
    p.cell(3, 3, z, Block.CopperLantern)
    p.box(-4, 4, z + 2, -4, 7, z + 4, Block.MortuarySilk)
  }
}
