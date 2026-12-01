import { palaceRooms } from './palace'
import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { octagon, citadelMantle, mageRoof, readingCircle } from '../toolkit/violet-roofs'

export function mageSpire(p: PrefabBuilder, x: number, z: number, base: number, r: number, height: number, rise: number) {
  const crown = base + height
  octagon(p, x, z, base, crown, r, Block.Marble)
  octagon(p, x, z, base + 1, base + 2, r + 1, Block.DockBrass)
  for (const s of [-1, 1]) {
    for (const offset of [-2, 2]) {
      p.box(x + s * r, crown - 10, z + offset, x + s * r, crown - 3, z + offset, Block.VioletAbbeyWindow + (p.rotation + 1) % 2)
      p.box(x + offset, crown - 10, z + s * r, x + offset, crown - 3, z + s * r, Block.VioletAbbeyWindow + p.rotation % 2)
    }
  }
  octagon(p, x, z, base + Math.floor(height * .43), base + Math.floor(height * .43) + 1, r, Block.VioletTuff)
  for (const s of [-1, 1]) {
    p.box(x + s * r, base + 5, z, x + s * r, crown - 11, z, Block.AmberAbbeyWindow + (p.rotation + 1) % 2)
    p.box(x, base + 5, z + s * r, x, crown - 11, z + s * r, Block.AmberAbbeyWindow + p.rotation % 2)
  }
  octagon(p, x, z, crown - 2, crown - 1, r + 1, Block.DockBrass)
  octagon(p, x, z, crown, crown + 1, r + 2, Block.Marble)
  p.place(mageRoof, [x, crown + 2, z], { brim: r + 3, rise })
  if (base === 1) watchRoom(p, x, z, r)
}

/** Ground-level spires open toward the city and shelter the watch. */
function watchRoom(p: PrefabBuilder, x: number, z: number, r: number) {
  octagon(p, x, z, 1, 5, r - 1, Block.Air)
  const dx = Math.abs(x) >= Math.abs(z) ? -Math.sign(x) : 0
  const dz = dx === 0 ? -Math.sign(z) : 0
  p.box(x, 1, z, x + dx * (r + 2), 3, z + dz * (r + 2), Block.Air)
  p.cell(x - dx * 2, 1, z - dz * 2, Block.OakParquet)
  p.cell(x - dx * 2, 2, z - dz * 2, Block.ChartPlinth)
  p.cell(x + dz * 2, 1, z - dx * 2, Block.UpholsteredBench)
  p.cell(x - dz * 2, 1, z + dx * 2, Block.FreightCrate)
  p.cell(x, 5, z, Block.HangingLantern)
}

export function violetCitadel(p: PrefabBuilder, radius: number, tower: string) {
  const eaves = 15, flat = radius - 5
  p.box(-radius, 1, -radius, radius, eaves, radius, Block.Travertine)
  p.box(1 - radius, 1, 1 - radius, radius - 1, eaves - 1, radius - 1, Block.Air)
  for (const s of [-1, 1]) {
    for (let offset = -flat + 4; offset <= flat - 3; offset += 7) {
      for (let y = 4; y <= 11; y++) {
        const w = y > 9 ? 0 : 1
        p.box(offset - w, y, s * radius, offset + w, y, s * radius, Block.VioletAbbeyWindow + p.rotation % 2)
        p.box(s * radius, y, offset - w, s * radius, y, offset + w, Block.VioletAbbeyWindow + (p.rotation + 1) % 2)
      }
    }
    for (const t of [-1, 1]) {
      if (radius <= 15 && s !== t) continue
      const height = radius <= 15 ? (t > 0 ? 17 : 24) : (t > 0 ? 30 : 42)
      mageSpire(p, s * (radius - 3), t * (radius - 3), 1, 4, height, radius <= 15 ? 9 : 15)
    }
  }
  p.place(citadelMantle, [0, eaves, 0], { radius })
  // A lit reading circle makes the treasury visible as soon as its doors come into view.
  p.place(readingCircle, [0, 0, 0], { radius: 8 })
  for (const side of [-1, 1]) for (const dz of [-5, 5]) {
    p.box(side * 5, 7, dz, side * 5, eaves, dz, Block.IronFence)
    p.cell(side * 5, 6, dz, Block.HangingLantern)
  }
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12
    p.cell(Math.round(3 * Math.cos(a)), 8 + Math.round(Math.sin(a)), Math.round(3 * Math.sin(a)), Block.DockBrass)
  }
  p.cell(0, 8, 0, Block.LeyLight)
  for (let x = -Math.floor(radius * .42) - 3; x > 4 - radius; x -= 4) {
    p.box(x, 1, -flat, x + 1, 4, -flat, Block.Bookcase)
    p.cell(x, 1, -flat + 4, Block.OakParquet)
    p.cell(x, 2, -flat + 4, Block.PotionBottles)
    p.box(x, 6, -radius, x, 6, -flat + 2, Block.CedarBoards)
    p.cell(x, 5, -flat + 2, Block.HangingLantern)
    p.cell(x, 1, -flat + 5, Block.WoodenSeat)
  }
  palaceRooms(p, radius)
  const twin = tower === 'Zwilling'
  const r = Math.max(6, Math.floor(radius * .34))
  const compact = radius <= 15
  const height = compact ? (tower === 'Hoch' ? 25 : 18) :
    (tower === 'Hoch' ? 52 : twin ? 38 : 34) + Math.floor(radius / 2)
  if (twin) for (const side of [-1, 1]) mageSpire(p, side * (r + 3), -4, eaves + 8, r, height, compact ? 12 : 24)
  else mageSpire(p, 0, -4, eaves + 8, r + 2, height, compact ? 14 : 27)
  for (let y = 1; y <= 11; y++) {
    const w = y < 7 ? 5 : 11 - y
    p.box(-w, y, radius, w, y, radius, Block.Air)
    for (const side of [-1, 1]) p.cell(side * (w + 1), y, radius + 1, Block.DockBrass)
  }
  for (const s of [-1, 1]) {
    p.box(s * 7, 1, radius + 2, s * 7, 7, radius + 2, Block.Marble)
    p.cell(s * 7, 8, radius + 2, Block.QuartzLantern)
  }
}

export function landingTowers(p: PrefabBuilder, half: number) {
  for (const s of [-1, 1]) mageSpire(p, s * 13, half - 12, 1, 5, 22, 16)
}
