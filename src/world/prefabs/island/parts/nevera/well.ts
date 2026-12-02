import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Lay the drum and its corbelled cap in chords, keeping the inside of the vault hollow. */
export function snowDrum(p: PrefabBuilder, high: boolean) {
  for (let z = -7; z <= 7; z++) {
    const half = Math.floor(Math.sqrt(7.5 ** 2 - z * z))
    p.box(-half, -9, z, half, 3, z, B.LimestoneAshlar)
    p.box(-half, -4, z, half, -4, z, B.GraniteAshlar)
    p.box(-half, 3, z, half, 3, z, B.Limestone)
    const inner = Math.floor(Math.sqrt(6.4 ** 2 - z * z))
    if (Number.isFinite(inner)) p.box(-inner, -8, z, inner, 3, z, B.Air)
  }
  for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) {
    const radius = Math.hypot(x, z)
    if (radius > 8.1) continue
    const y = 4 + Math.floor((8.1 - radius) / (high ? 1.65 : 3.1))
    p.cell(x, y, z, B.BlueSlate)
    p.cell(x, y + 1, z, B.SlateShingleHalf)
    if (radius < 6.4 && y > 4) p.box(x, 4, z, x, y - 1, z, B.Air)
  }
  const peak = high ? 8 : 6
  p.box(-1, 4, 0, 0, peak + 1, 0, B.Air)
  for (const x of [-2, 1]) p.box(x, peak, 0, x, peak + 2, 0, B.LarchLog)
  p.box(-2, peak + 2, 0, 1, peak + 2, 0, B.LarchBoards)
  p.box(-1, -2, 0, -1, peak + 1, 0, B.HempBridgeHanger)
  p.cell(-1, -3, 0, B.RopeCoil)
  p.box(-1, 1, 5, 1, 3, 8, B.Air)
  p.box(-1, 0, 5, 1, 0, 8, B.GraniteAshlar)
  p.box(-1, 0, 3, -1, 0, 4, B.GraniteAshlar)
  for (const x of [-2, 2]) {
    p.box(x, 1, 6, x, 3, 6, B.LarchLog)
    p.cell(x, 2, 7, B.CopperLantern)
  }
  p.box(-2, 4, 6, 2, 4, 7, B.LarchBoards)
}

/** Lead the treads clockwise around the snow stack, down to the exposed ice shelf. */
export function cellarStair(p: PrefabBuilder) {
  for (let x = 0; x <= 3; x++) {
    p.box(x, -x, 3, x, -x, 4, B.LimestoneStairs + (p.rotation + 1) % 4)
    p.box(x, -8, 3, x, -x - 1, 4, B.Limestone)
  }
  p.box(4, -8, 2, 5, -4, 4, B.LimestoneAshlar)
  for (let z = 1; z >= -2; z--) {
    const y = z - 5
    p.box(4, -8, z, 5, y - 1, z, B.Limestone)
    p.box(4, y, z, 5, y, z, B.LimestoneStairs + p.rotation)
  }
  p.box(2, -8, -4, 5, -8, -3, B.SlateAshlar)
  p.box(-3, -8, -4, 3, -8, -2, B.SlateAshlar)
  for (let z = -1; z <= 2; z++) {
    const half = z === 2 ? 2 : 3
    p.box(-half, -8, z, half, -6, z, B.Snow)
  }
  p.box(-2, -5, 0, 1, -5, 1, B.Snow)
  p.box(-3, -8, -2, 0, -7, -2, B.Ice)
  p.cell(-3, -6, -2, B.CeramicJug)
  for (let y = -7; y <= 0; y++) p.cell(-3, y, -5, y % 2 ? B.LarchBoards : B.IvoryTile)
  p.cell(-5, -3, 3, B.SlateAshlar)
  p.cell(-5, -2, 3, B.CopperLantern)
  p.cell(5, -2, -2, B.SlateAshlar)
  p.cell(5, -1, -2, B.CopperLantern)
  p.cell(0, -6, -6, B.SlateAshlar)
  p.cell(0, -5, -6, B.SaltLantern)
}
