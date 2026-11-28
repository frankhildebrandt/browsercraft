import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { mageSpire } from './spires'

const extent = (rx: number, rz: number, z: number) =>
  Math.abs(z) >= rz ? 0 : Math.floor(rx * Math.sqrt(1 - (z / rz) ** 2))

/** A continuous elliptical curtain backs four curved rows of inward-facing inhabited houses. */
export function inhabitedRing(p: IslandPrefab, rx: number, rz: number, wall: number) {
  for (let z = 1 - rz; z < rz; z++) {
    const outer = extent(rx - 1, rz, z), inner = extent(rx - 4, rz - 3, z)
    for (const s of [-1, 1]) {
      p.box(s * inner, 1, z, s * outer, 8, z, wall)
      p.box(s * inner, 6, z, s * outer, 6, z, Block.DockBrass)
      p.box(s * inner, 9, z, s * outer, 9, z, Block.IvoryTile)
    }
  }
  let houses = 0
  for (let face = 0; face < 4; face++) {
    const across = face % 2 ? rz : rx, outward = face % 2 ? rx : rz
    const s = face < 2 ? 1 : -1
    const end = Math.floor((across - 6) / Math.SQRT2)
    const total = 2 * end + 1, count = Math.max(5, Math.round(total / 17))
    for (let i = 0; i < count; i++) {
      const left = -end + Math.floor(i * total / count)
      const right = -end + Math.floor((i + 1) * total / count) - 1
      const mid = Math.floor((left + right) / 2)
      const eaves = 11 + Math.floor(p.roll(8990 + face, i) * 7)
      const stone = p.roll(8994 + face, i) < .5 ? Block.Travertine : Block.Marble
      for (let q = left; q <= right; q++) {
        const back = extent(outward - 3, across - 3, q)
        const front = back - 11
        const strip = (a: number, b: number, y: number, top: number, id: number) => {
          if (face % 2) p.box(s * a, y, q, s * b, top, q, id)
          else p.box(q, y, s * a, q, top, s * b, id)
        }
        const partyWall = q === left || q === right
        strip(front, partyWall ? back : front, 1, eaves, stone)
        strip(back, back, 7, eaves, stone)
        if (!partyWall) {
          if (Math.abs(q - mid) <= 1) strip(front, front, 1, 4, Block.Air)
          if ((q - left) % 5 < 2) {
            strip(front, front, 7, 9, Block.AmberAbbeyWindow)
            strip(back, back, 10, 12, Block.VioletAbbeyWindow)
          }
          const home = i % 2 === 0
          const offset = q - mid
          strip(front + 1, back - 1, 0, 0, home ? Block.OakParquet : Block.EbonyParquet)
          strip(back - 1, back - 1, 1, 2, Block.CedarBoards)
          strip(back - 1, back - 1, 5, 5, Block.DockBrass)
          if (Math.abs(offset) <= 1) strip(front + 2, front + 7, 1, 1, home ? Block.RedCarpet : Block.BlueCarpet)
          if (Math.abs(offset) === 4) {
            strip(front, back, 6, 6, Block.CedarBoards)
            strip(front + 6, front + 6, 5, 5, Block.IronFence)
            strip(front + 6, front + 6, 4, 4, Block.HangingLantern)
          }
          if (Math.abs(offset) <= 1) {
            strip(back - 1, back, 3, 6, offset === 0 ? Block.VioletAbbeyWindow : Block.AmberAbbeyWindow)
            strip(back - 2, back - 2, 2, 2, Block.CedarBoards)
          }
          if (Math.abs(offset) >= 2 && Math.abs(offset) <= 5) {
            const frame = Math.abs(offset) === 2 || Math.abs(offset) === 5
            strip(back - 2, back - 2, 1, 3, frame ? Block.CedarBoards : Block.Bookcase)
            strip(back - 2, back - 2, 4, 4, Block.CedarBoards)
            if (offset % 3 === 0) strip(back - 2, back - 2, 5, 5, Block.CeramicJug)
          }
          if (home && offset >= -5 && offset <= -2) {
            strip(front + 8, front + 8, 2, 4, Block.VioletAbbeyWindow)
            strip(front + 6, front + 8, 5, 5, Block.CanvasOchre)
            if (offset === -5 || offset === -2) strip(front + 8, front + 8, 1, 5, Block.CedarBoards)
            if (offset === -5) {
              strip(front + 6, front + 6, 1, 1, Block.BirchParquet)
              strip(front + 6, front + 6, 2, 2, Block.CeramicJug)
            }
          }
          if (offset === 3 || offset === 4) {
            strip(front + 4, front + 4, 1, 1, Block.OakParquet)
            strip(front + 4, front + 4, 2, 2, offset === 3 ? Block.PotionBottles : Block.CeramicJug)
            if (home) strip(front + 3, front + 3, 1, 1, Block.WickerStool)
          }
          if (home && offset === -3) {
            const foot = s * (front + 5)
            p.bed(face % 2 ? foot : q, 1, face % 2 ? q : foot, [0, 3, 2, 1][face])
          }
          if (!home && offset >= -5 && offset <= -2) {
            strip(front + 5, front + 5, 1, 1, Block.CedarBoards)
            if (offset !== -4) strip(front + 5, front + 5, 2, 2, offset === -5 ? Block.CeramicJug : Block.PotionBottles)
            if (offset === -5) strip(front + 6, front + 7, 1, 1, Block.CedarBoards)
          }
        }
        for (let k = 0; k <= 6; k++) {
          const tile = k === 0 || k === 6 ? Block.DockBrass : Block.MageRoofTile
          strip(front - 1 + k, front - 1 + k, eaves + k, eaves + k, tile)
          strip(back + 1 - k, back + 1 - k, eaves + k, eaves + k, tile)
        }
      }
      if (i % 3 === 1) {
        const at = extent(outward - 8, across - 8, mid)
        const x = face % 2 ? s * at : mid, z = face % 2 ? mid : s * at
        mageSpire(p, x, z, eaves, 3, 13 + Math.floor(p.roll(8998, x, z) * 12), 12)
      }
      houses++
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    mageSpire(p, sx * Math.floor((rx - 9) / Math.SQRT2), sz * Math.floor((rz - 9) / Math.SQRT2), 1, 5, 29, 17)
  return houses
}
