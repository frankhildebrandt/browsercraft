import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from './roofs'

/** Taper four slate planes to a finial. The corner tiles rise diagonally towards the centre. */
export function gothicSpire(p: PrefabBuilder, { radius }: { radius: number }) {
  for (let r = radius; r > 0; r--) {
    const y = 2 * (radius - r)
    p.box(1 - r, y + 1, 1 - r, r - 1, y + 1, r - 1, B.SlateAshlar)
    for (const side of [-1, 1]) {
      for (const [x, z, bearing] of [[side * r, 0, side > 0 ? 1 : 3], [0, side * r, side > 0 ? 2 : 0]]) {
        const dx = z ? r - 1 : 0, dz = x ? r - 1 : 0
        p.box(x - dx, y, z - dz, x + dx, y, z + dz, B.SlateAshlar)
        p.box(x - dx, y + 1, z - dz, x + dx, y + 1, z + dz, B.SlateRoof + (p.rotation + bearing) % 4)
      }
      for (const end of [-1, 1]) {
        const turn = side < 0 ? (end < 0 ? 0 : 3) : (end < 0 ? 1 : 2)
        p.cell(side * r, y, end * r, B.SlateAshlar)
        p.cell(side * r, y + 1, end * r, B.SlateHipToe + (turn + p.rotation) % 4)
      }
    }
  }
  p.cell(0, radius * 2, 0, B.MemorialFinial)
}

type Footprint = { halfWidth: number; halfLength: number }

/** Ring a recessed copper roof with crenellations and four capped corner turrets. */
export function citadelRoof(p: PrefabBuilder, size: Footprint) {
  houseRoof(p, { ...size, form: 'parapet', covering: 'patina' })
  const w = size.halfWidth + 1, l = size.halfLength + 1
  for (const side of [-1, 1]) {
    for (let x = -w + 2; x < w - 1; x += 2) p.cell(x, 2, side * l, B.CrownAshlar)
    for (let z = -l + 2; z < l - 1; z += 2) p.cell(side * w, 2, z, B.CrownAshlar)
    for (const end of [-1, 1]) {
      const x = side * (w - 1), z = end * (l - 1)
      p.box(x - 1, 1, z - 1, x + 1, 1, z + 1, B.CrownAshlar)
      p.place(gothicSpire, [x, 2, z], { radius: 1 })
    }
  }
}

/** Pale transverse ribs and violet ridge lights mark the mausoleum from the approach. */
export function ossuaryRoof(p: PrefabBuilder, { halfWidth: w, halfLength: l }: Footprint) {
  for (let x = -w; x <= w; x++) {
    const y = w - Math.abs(x)
    const slope = B.SlateRoof + (p.rotation + (x < 0 ? 3 : 1)) % 4
    for (let z = -l; z <= l; z++) {
      const rib = (z + l) % 4 === 0
      if (y > 0) p.cell(x, y - 1, z, rib ? B.MoonIvory : B.GraveShale)
      p.cell(x, y, z, x === 0 ? B.SlateRidge + (p.rotation + 1) % 4 : rib
        ? B.MarbleRoofPitch + (p.rotation + (x < 0 ? 3 : 1)) % 4 : slope)
      if (x === 0 && rib) p.cell(x, y, z, B.AmethystVault)
    }
    if (y > 1) for (const z of [-l, l]) p.box(x, 0, z, x, y - 2, z, B.CryptMasonry)
  }
}

/** Enclose a stepped glasshouse with horizontal skylights and glazed risers. */
export function glassRoof(p: PrefabBuilder, { halfWidth: w, halfLength: l }: Footprint) {
  for (let x = -w; x <= w; x++) {
    const y = Math.floor((w - Math.abs(x)) / 2)
    p.box(x, y, -l, x, y, l, B.RoofSkylight)
    if (x === 0) p.box(x, y + 1, -l, x, y + 1, l, B.CopperRidge + (p.rotation + 1) % 4)
    if (y === 0) continue
    if ((w - Math.abs(x)) % 2 === 0) p.box(x, y - 1, -l, x, y - 1, l, B.CopperWindow + (p.rotation + 1) % 2)
    for (const z of [-l, l]) p.box(x, 0, z, x, y - 1, z, B.CopperWindow + p.rotation % 2)
  }
}
