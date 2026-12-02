import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { terraceSteps } from '../terrace-steps'

// Each run is one uninterrupted piece of the ivory inlay, read from the audience.
const letters = [
  ['1111', '1000', '1111', '0001', '1111'],
  ['1001', '1001', '1111', '1001', '1001'],
  ['0110', '1001', '1111', '1001', '1001'],
  ['1110', '1001', '1110', '1010', '1001'],
]

export function stageAndBackline(p: PrefabBuilder, trim: number) {
  p.box(-12, 1, -12, 12, 2, -5, B.TarredTimber)
  p.box(-12, 2, -12, 12, 2, -5, B.LarchParquet)
  p.place(terraceSteps, [-2, 0, -2], { width: 5, rise: 2, stair: B.OakStairs, base: B.TarredTimber })
  for (const side of [-1, 1]) {
    p.box(side * 3, 1, -5, side * 11, 1, -5, trim)
    // Paired grille-fronted speaker stacks stand in the wings clear of the inscription.
    const x = side * 11
    p.box(x - 1, 3, -7, x + 1, 6, -6, B.GraphiteClinker)
    p.box(x, 3, -6, x, 6, -6, B.CopperGrille)
    p.cell(x, 7, -7, B.QuartzLantern)
  }
  p.box(-11, 3, -11, 11, 11, -11, B.GraphiteClinker)
  for (const y of [5, 11]) p.box(-10, y, -11, 10, y, -11, trim)
  for (const [i, glyph] of letters.entries()) {
    for (const [row, bits] of glyph.entries()) {
      for (const run of bits.matchAll(/1+/g)) {
        const x = -9 + 5 * i + run.index
        p.box(x, 10 - row, -11, x + run[0].length - 1, 10 - row, -11, B.MoonIvory)
      }
    }
  }

  // The organ's three independent valves can actually be played from the front of the console.
  p.box(-8, 3, -10, -4, 3, -9, B.WoodPaneling)
  for (const [i, key] of [B.OrganBassKey, B.OrganThirdKey, B.OrganFifthKey].entries()) {
    p.cell(-7 + i, 4, -9, key)
    p.box(-7 + i, 4, -10, -7 + i, 4 + Number(i === 0), -10, B.OrganFlue)
  }
  p.cell(5, 3, -9, B.WickerStool)
  for (const [x, z] of [[4, -8], [6, -8]]) {
    p.cell(x, 3, z, B.TarredTimber)
    p.cell(x, 4, z, B.ResonanceBowl + (x === 4 ? 0 : 2))
  }
}

interface FestivalColors { cloth: number; slope: number; trim: number }

/** Two tension profiles share the mast shoes and lighting bridge. Taper the coloured panels towards the pit. */
export function festivalCanopy(p: PrefabBuilder, form: 'Firstsegel' | 'Doppelsegel', colors: FestivalColors) {
  const height = (edge: number) => {
    const span = Math.abs(edge - .5)
    return form === 'Firstsegel' ? 12 + Math.round((14 - span) / 3)
      : 12 + Math.round(4 - Math.abs(span - 6.5) * .55)
  }
  for (let x = -14; x <= 14; x++) {
    const left = height(x), right = height(x + 1), base = Math.min(left, right) - 1
    const front = -2 - Math.floor(Math.abs(x) / 5)
    const stripe = Math.abs(x) === 2 || Math.abs(x) === 10
    const cloth = stripe ? B.CanvasLinen : colors.cloth
    p.box(x, base, -13, x, base, front, cloth)
    if (left !== right) {
      const bearing = (p.rotation + (right > left ? 3 : 1)) % 4
      p.box(x, base + 1, -13, x, base + 1, front, (stripe ? B.CanvasRoof : colors.slope) + bearing)
    }
    // Let daylight fall on the instruments through a ribbon of glazing in each wing.
    if (Math.abs(x) >= 3 && Math.abs(x) <= 9) {
      p.box(x, base, -10, x, base + 1, -8, B.Air)
      p.box(x, base, -10, x, base, -8, B.RoofSkylight)
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 12
    for (const z of [-11, -5]) {
      p.box(x, 2, z, x, height(x) - 2, z, B.TarredTimber)
      p.cell(x, 2, z, B.GraniteAshlar)
      p.cell(x, 8, z, colors.trim)
      p.box(x - side, 11, z, x, 11, z, B.TarredTimber)
    }
  }
  p.box(-12, 12, -5, 12, 12, -5, B.TarredTimber)
  for (const x of [-8, -4, 0, 4, 8]) {
    p.cell(x, 12, -5, colors.trim)
    p.cell(x, 11, -5, B.QuartzLantern)
  }
  // Connect the fly tower to the sail at its peak(s), with matching visible spar caps above.
  for (const x of form === 'Firstsegel' ? [0] : [-6, 6]) {
    const peak = height(x)
    p.box(x, 12, -11, x, peak, -11, B.TarredTimber)
    p.cell(x, peak + 1, -11, colors.trim)
  }
}
