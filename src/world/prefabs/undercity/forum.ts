import { Block } from '../../block-ids'
import type { PrefabBuilder } from '../island/prefab-builder'
import { arch, chamber, drapery, pendant } from './vault'

export const FORUM_X = 25
export const FORUM_Z = 23

/** Bridge the sunken ring canal and climb to the upper trading gallery. */
function quay(p: PrefabBuilder, _: undefined) {
  p.box(-3, -1, 8, 3, 0, 16, Block.CryptMasonry)
  p.box(-2, 0, 8, 2, 0, 16, Block.RunePavement)
  for (let i = 0; i < 3; i++) {
    p.box(-2, i + 1, 10 - i, 2, i + 1, 10 - i, Block.CryptStairs + (p.rotation + 2) % 4)
  }
  for (const x of [-3, 3]) {
    p.box(x, 1, 11, x, 1, 16, Block.StoneBridgeParapet)
    p.cell(x, 2, 15, Block.CopperLantern)
  }
}

/** An open-sided mortuary pavilion with a skull set into the ridge above the processional steps. */
function pavilion(p: PrefabBuilder) {
  for (const side of [-1, 1]) {
    for (const z of [-5, 5]) {
      const x = side * 5
      p.box(x, 1, z, x, 8, z, Block.ArcadePier)
      p.box(x - 1, 8, z, x + 1, 8, z, Block.OssuaryRelief)
      p.cell(x, 9, z, Block.SporeLantern)
    }
    for (let i = 0; i < 6; i++) {
      const x = side * (6 - i), y = 9 + Math.floor(i / 2)
      p.box(x, y, -6, x, y, 6, Block.AmethystVault)
      p.cell(x, y + 1, 6, Block.BasaltHalf)
    }
    p.box(side * 7, 4, -2, side * 7, 5, 2, Block.OssuaryRelief)
    p.cell(side * 8, 5, 0, Block.SkullKeystone)
    p.box(side * 8, 1, 1, side * 8, 4, 1, Block.GraveBrine)
    p.cell(side * 6, 4, 2, Block.LitCryptLantern)
    drapery(p, 0, side * 5, 8)
  }
  p.box(0, 12, -6, 0, 12, 6, Block.CrownAshlar)
  p.box(-3, 4, -2, 3, 4, 1, Block.BasaltBricks)
  p.box(-2, 5, -1, 2, 5, 0, Block.OssuaryRelief)
  // A recessed pair of sockets, split jaw and tiered brow read in silhouette from the canal.
  p.box(-2, 13, 4, 2, 15, 6, Block.MoonIvory)
  p.box(-1, 16, 4, 1, 16, 6, Block.MoonIvory)
  for (const x of [-1, 1]) {
    p.cell(x, 14, 6, Block.Air)
    p.cell(x, 14, 5, Block.Witchglass)
    p.cell(x, 12, 6, Block.MoonIvory)
  }
  p.cell(0, 13, 6, Block.PolishedObsidian)
  pendant(p, 0, 7, 2, 11)
}

/** Project a canopied trading bay from the wall on brackets above the quay. */
function wallArcade(p: PrefabBuilder, _: undefined) {
  p.box(-16, 6, 19, 16, 6, 21, Block.AmethystVault)
  for (const x of [-12, 0, 12]) {
    p.box(x - 4, 6, 17, x + 4, 6, 21, Block.AmethystVault)
    p.box(x - 4, 7, 17, x + 4, 7, 17, Block.OssuaryRelief)
    for (const post of [x - 4, x + 4]) {
      p.box(post, 1, 18, post, 12, 18, Block.ArcadePier)
      p.cell(post, 12, 17, Block.SporeLantern)
    }
    drapery(p, x, 17, 11)
    pendant(p, x, 4, 18, 6)
    p.cell(x + 2, 1, 20, Block.FreightCrate)
  }
  for (const x of [-12, 12]) {
    p.box(x - 1, 7, 17, x + 1, 7, 17, Block.Air)
    for (let i = 0; i < 6; i++) {
      p.box(x - 1, i + 1, 11 + i, x + 1, i + 1, 11 + i, Block.CryptStairs + p.rotation)
    }
  }
}

/** The canal, four crossings and an elevated skull dais form the city's central landmark. */
export function canalForum(p: PrefabBuilder, accent: number) {
  chamber(p, FORUM_X, FORUM_Z, 24)
  for (let z = -16; z <= 16; z++) {
    for (let x = -16; x <= 16; x++) {
      const r = Math.max(Math.abs(x), Math.abs(z), Math.abs(x) + Math.abs(z) - 8)
      if (r >= 11 && r <= 15) {
        p.cell(x, 0, z, Block.Air)
        p.cell(x, -1, z, Block.GraveBrine)
      } else if (r <= 8) {
        p.cell(x, 3, z, Block.RunePavement)
        if (r === 8) p.cell(x, 2, z, Block.OssuaryRelief)
      }
    }
  }
  for (const turn of [0, 1, 2, 3] as const) p.place(quay, [0, 0, 0], undefined, turn)
  pavilion(p)
  p.place(wallArcade, [0, 0, 0], undefined, 1)
  p.place(wallArcade, [0, 0, 0], undefined, 3)
  for (const z of [-18, 18]) {
    arch(p, z, 10, 10)
    for (const x of [-15, 15]) {
      drapery(p, x, z, 9)
      pendant(p, x, 5, z, 16)
      p.cell(x, 1, z, Block.CeramicJug)
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-10, 10]) {
      const x = side * 18
      p.box(x, 1, z, x, 17, z, Block.ArcadePier)
      p.box(x - 1, 7, z, x + 1, 7, z, accent)
      p.cell(x - side, 3, z, Block.LitCryptLantern)
    }
    for (const z of [-7, 7]) {
      p.cell(side * 14, -1, z, Block.Witchglass)
      p.cell(side * 14, 0, z, Block.GraveBrine)
    }
  }
}
