import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

/** Frame a submerged passage with two whole blocks of swimming clearance. */
export function drownedPortico(p: PrefabBuilder, { width, broken = false }: { width: number; broken?: boolean }) {
  const { stone, trim } = p.palette
  for (const side of [-1, 1]) {
    const x = side * width
    p.cell(x, 1, 0, Block.TideLimestone)
    p.cell(x, 2, 0, broken && side > 0 ? Block.Water : stone)
    if (!broken || side < 0) p.box(x, 3, 0, x - side, 3, 0, trim)
  }
  if (broken) return
  p.box(1 - width, 3, 0, width - 1, 3, 0, stone)
  p.cell(0, 3, 0, Block.ShellRelief)
}

/** Join the swimming lane to open water at its floor level. */
export function diveAccess(p: PrefabBuilder, z: number, x = 0) {
  p.post(x, 0, z, Block.TideLimestone)
  p.box(x, 1, z, x, 3, z, Block.Water)
  p.access(x, z, 0)
}

/** A timber surround holds the gate in the flooded stonework. */
export function drownedGate(p: PrefabBuilder, z: number, x = 0) {
  for (const jamb of [x - 1, x + 1]) p.box(jamb, 1, z, jamb, 3, z, Block.TarredTimber)
  p.cell(x, 3, z, Block.TarredTimber)
  p.cell(x, 1, z, Block.OakGate + p.rotation % 2)
}
