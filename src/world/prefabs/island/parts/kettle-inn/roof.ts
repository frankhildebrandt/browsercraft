import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export const innRoofs = {
  Ziegel: [B.ClayRoofTile, B.ClayRoof, B.TileRidge],
  Schiefer: [B.SlateMosaic, B.SlateRoof, B.SlateRidge],
} as const
export type InnRoof = keyof typeof innRoofs

/**
 * A 45-degree saddle roof whose ridge runs along local X. Each course is a wedge on a full shell block,
 * so the eaves overhang the walls by one block and the gables stay open for the caller to close.
 */
export function saddleAlongX(p: PrefabBuilder, { x0, x1, zMin, zMax, y, covering }: {
  x0: number; x1: number; zMin: number; zMax: number; y: number; covering: InnRoof
}) {
  const [shell, wedge, ridge] = innRoofs[covering]
  const crown = Math.floor((zMax - zMin) / 2)
  for (let z = zMin; z <= zMax; z++) {
    const d = Math.min(z - zMin, zMax - z)
    p.box(x0, y + d - 1, z, x1, y + d - 1, z, shell)
    const top = d === crown ? ridge + p.rotation % 4 : wedge + (p.rotation + (z - zMin < zMax - z ? 0 : 2)) % 4
    p.box(x0, y + d, z, x1, y + d, z, top)
  }
}

/** Height of the shell under the roof surface at local `z`, for closing a gable below it. */
export function shellHeight(z: number, zMin: number, zMax: number, y: number) {
  return y + Math.min(z - zMin, zMax - z) - 1
}
