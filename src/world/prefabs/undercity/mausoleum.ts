import { Block } from '../../block-ids'
import type { IslandPrefab } from '../island/island-prefab'
import { arch, pendant } from './vault'

/** Opposing flights share full-width landings, from the tomb threshold down to the canals. */
export function mausoleum(p: IslandPrefab, flights: number) {
  const bottom = -10 * flights
  p.box(-7, bottom - 1, -8, 7, 9, 9, Block.CryptMasonry)
  p.box(-5, bottom + 1, -7, 5, 8, 8, Block.Air)
  p.box(-1, bottom + 1, -5, 1, 0, 4, Block.OssuaryRelief)
  for (let n = 0; n <= flights; n++) {
    const level = -10 * n, south = n % 2 === 0
    p.box(-5, level, south ? 5 : -7, 5, level, south ? 8 : -6, Block.RunePavement)
    p.cell(0, level + 3, south ? 8 : -7, Block.CopperLantern)
    if (n === flights) break
    for (let i = 0; i < 10; i++) {
      const z = south ? 4 - i : i - 5
      p.box(south ? -5 : 2, level - i, z, south ? -2 : 5, level - i, z,
        Block.CryptStairs + (p.rotation + (south ? 0 : 2)) % 4)
    }
  }
  p.box(-5, 0, -7, 5, 0, -6, Block.RunePavement)
  p.box(-1, 0, -5, 5, 0, 4, Block.RunePavement)
  p.box(1, 1, -2, 4, 1, 2, Block.BasaltHalf)
  p.box(2, 2, -1, 3, 2, 1, Block.OssuaryRelief)
  for (const x of [-7, 7]) for (const z of [-8, 9]) {
    p.box(x, 1, z, x, 10, z, Block.ArcadePier)
    p.cell(x, 11, z, Block.MemorialFinial)
  }
  for (let x = -8; x <= 8; x++) {
    const y = 9 + 8 - Math.abs(x)
    p.box(x, 9, -9, x, y, 10, Block.CryptMasonry)
    p.box(x, y, -9, x, y, 10, x === 0 ? Block.GraveShale : Block.SlateRoof + (p.rotation + (x < 0 ? 3 : 1)) % 4)
  }
  p.box(-3, 1, 8, 3, 6, 10, Block.Air)
  arch(p, 9, 4, 4)
  // A stone pediment, side tombs and grave markers make the descent visible from the approach.
  for (let x = -7; x <= 7; x++) {
    const course = 10 + Math.floor((7 - Math.abs(x)) * .7)
    p.box(x, course, 10, x, course, 11, Block.OssuaryRelief)
  }
  p.box(-1, 10, 11, 1, 12, 11, Block.CrownAshlar)
  p.cell(0, 11, 11, Block.SkullKeystone)
  for (const side of [-1, 1]) {
    for (const z of [-5, 2, 9]) {
      const x = side * 11, ground = p.ground(x, z)
      p.box(x - 1, ground, z - 1, x + 1, ground + 1, z + 1, Block.GraveShale)
      p.box(x, ground + 2, z - 1, x, ground + 3, z - 1, Block.OssuaryRelief)
      p.cell(x, ground + 4, z - 1, Block.MemorialFinial)
    }
    p.box(side * 7, 1, 10, side * 7, 11, 11, Block.CrownAshlar)
    p.cell(side * 7, 12, 10, Block.MemorialFinial)
  }
  for (const x of [-5, 5]) pendant(p, x, 4, 10, 8)
  for (let z = 10; z <= 14; z++) {
    for (let x = -4; x <= 4; x++) {
      const ground = p.ground(x, z)
      p.box(x, Math.min(ground, 0), z, x, 0, z, Block.SlateAshlar)
      p.box(x, 1, z, x, Math.max(4, ground + 1), z, Block.Air)
    }
  }
  for (let x = -3; x <= 3; x++) {
    const ground = p.ground(x, 15)
    if (ground < 0) p.cell(x, 0, 14, Block.CryptStairs + (p.rotation + 2) % 4)
    if (ground > 0) p.cell(x, 1, 14, Block.CryptStairs + p.rotation)
    p.box(x, ground + 1, 15, x, ground + 3, 15, Block.Air)
  }
  p.access(0, 15)
  p.box(-3, bottom + 1, 8, 3, bottom + 6, 10, Block.Air)
}
