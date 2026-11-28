import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Draw an octagonal course with square faces wide enough for lancet windows. */
export function octagon(p: PrefabBuilder, x: number, z: number, low: number, high: number, r: number, block: number) {
  const cut = Math.round(r * .56)
  p.box(x - r, low, z - r + cut, x + r, high, z + r - cut, block)
  for (let k = 1; k <= cut; k++) for (const s of [-1, 1]) {
    const edge = z + s * (r - cut + k)
    p.box(x - r + k, low, edge, x + r - k, high, edge, block)
  }
}

export function mageRoof(p: PrefabBuilder, { brim, rise, tile = Block.MageRoofTile, trim = Block.DockBrass, light = Block.LeyLight }: {
  brim: number; rise: number; tile?: number; trim?: number; light?: number
}) {
  for (let k = 0; k < rise; k++) {
    const width = Math.ceil(brim * (1 - k / rise) ** 1.65)
    octagon(p, 0, 0, k, k, width, k === 0 ? trim : tile)
  }
  p.box(0, rise, 0, 0, rise + 3, 0, trim)
  p.cell(0, rise + 4, 0, light)
}

/** Tile an octagonal reading floor with a two-course mosaic border. */
export function readingCircle(p: PrefabBuilder, { radius, tile = Block.IvoryTile, border = Block.BasinMosaic }: {
  radius: number; tile?: number; border?: number
}) {
  octagon(p, 0, 0, 0, 0, radius, border)
  if (radius > 1) octagon(p, 0, 0, 0, 0, radius - 2, tile)
}

/** Cap the blue ceramic dome with two intersecting brass orbits and a ley light. */
export function observatoryRoof(p: PrefabBuilder, { radius, rise }: { radius: number; rise: number }) {
  for (let level = 0; level < rise; level++) {
    const r = Math.ceil(radius * Math.sqrt(1 - (level / rise) ** 2))
    octagon(p, 0, 0, level, level, r, level === 0 ? Block.DockBrass : Block.BlueCeramic)
  }
  const orbit = Math.max(1, radius - 2), center = rise + orbit - 1
  const samples = Math.max(64, orbit * 9)
  for (let i = 0; i < samples; i++) {
    const angle = 2 * Math.PI * i / samples
    const dx = Math.round(orbit * Math.cos(angle)), dy = Math.round(orbit * Math.sin(angle))
    p.cell(dx, center + dy, 0, Block.DockBrass)
    p.cell(-Math.round(dy * .45), center + Math.round(dy * .75), dx, Block.DockBrass)
  }
  p.cell(0, center, 0, Block.LeyLight)
}

/** Draw the promenade's striped canopy from the centre of its ridge, with eaves below local zero. */
export function marketCanopy(p: PrefabBuilder, { halfWidth, halfLength, cloth = Block.CanvasOchre, tile = Block.MageRoofTile }: {
  halfWidth: number; halfLength: number; cloth?: number; tile?: number
}) {
  for (let x = -halfWidth; x <= halfWidth; x++) {
    const y = -Math.floor(Math.abs(x) / 2)
    p.box(x, y, -halfLength, x, y, halfLength, x % 3 === 0 ? cloth : tile)
  }
}

/** Stack receding square courses beneath the central tower of the violet keep. */
export function citadelMantle(p: PrefabBuilder, { radius, courses = 9, trim = Block.DockBrass, tile = Block.MageRoofTile }: {
  radius: number; courses?: number; trim?: number; tile?: number
}) {
  for (let k = 0; k < Math.min(courses, radius + 1); k++) {
    p.box(k - radius, k, k - radius, radius - k, k, radius - k, k === 0 ? trim : tile)
  }
}
