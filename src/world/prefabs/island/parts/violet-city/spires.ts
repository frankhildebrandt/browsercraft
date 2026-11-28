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
    for (let x = 7; x < radius - 4; x += 6) {
      p.box(s * x, 1, -flat, s * x + 1, 4, -flat, Block.Bookcase)
      p.cell(s * x, 1, -flat + 4, Block.DiningTable)
      p.cell(s * x, 1, -flat + 5, Block.WoodenSeat)
    }
    for (const t of [-1, 1]) {
      const height = t > 0 ? 30 : 42
      mageSpire(p, s * (radius - 3), t * (radius - 3), 1, 4, height, 15)
    }
  }
  p.place(citadelMantle, [0, eaves, 0], { radius })
  // A lit reading circle makes the treasury visible as soon as its doors come into view.
  p.place(readingCircle, [0, 0, 0], { radius: 8 })
  for (const side of [-1, 1]) for (const dz of [-5, 5]) {
    p.box(side * 5, 1, dz, side * 5, 2, dz, Block.DockBrass)
    p.cell(side * 5, 3, dz, Block.QuartzLantern)
  }
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12
    p.cell(Math.round(3 * Math.cos(a)), 8 + Math.round(Math.sin(a)), Math.round(3 * Math.sin(a)), Block.DockBrass)
  }
  p.cell(0, 8, 0, Block.LeyLight)
  const twin = tower === 'Zwilling'
  const r = Math.max(6, Math.floor(radius * .34))
  const height = (tower === 'Hoch' ? 52 : twin ? 38 : 34) + Math.floor(radius / 2)
  if (twin) for (const side of [-1, 1]) mageSpire(p, side * (r + 3), -4, eaves + 8, r, height, 24)
  else mageSpire(p, 0, -4, eaves + 8, r + 2, height, 27)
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
