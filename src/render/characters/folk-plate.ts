import { plateShape } from './armor-fit'
import type { ArmorFace, ArmorFit, PlateShape } from './armor-fit'
import type { Finish } from './pixel-mesh'
import { shade } from './pixel-mesh'

type Tone = 'base' | 'raised' | 'shadow' | 'accent' | 'trim'
export type Plate = readonly [shape: PlateShape, x: number, y: number, width: number, height: number, face: number, tone?: Tone]

export interface ChestDesign {
  plates: readonly Plate[]
  engraving: readonly [face: ArmorFace, depth: number]
}

export interface ArmorStyle {
  finish?: Finish
  shoulders: readonly Plate[]
  shoulderEngraving: readonly [face: ArmorFace, depth: number]
  smallerSide?: number
  insignia: PlateShape
  crest: Plate
  cheeks: PlateShape
}

const colors = {
  base: (fit: ArmorFit) => fit.primary,
  raised: (fit: ArmorFit) => shade(fit.primary, 1.25),
  shadow: (fit: ArmorFit) => shade(fit.primary, .57),
  accent: (fit: ArmorFit) => fit.secondary,
  trim: (fit: ArmorFit) => fit.trim,
}

/** Scale the relief with armor weight while keeping all the plates attached to the lining. */
export function strikePlates(fit: ArmorFit, plates: readonly Plate[], outerScale = 1, solid = false) {
  for (const [shape, x, y, width, height, depth, tone = 'base'] of plates) {
    const front = plateDepth(fit, depth)
    const back = solid ? -.55 + (front - .64) : Math.max(.32, front - .39)
    fit.plate(plateShape[shape], [x * outerScale, y * outerScale, width * outerScale, height * outerScale],
      [back, front - .145, front], colors[tone](fit))
  }
}

export const plateDepth = (fit: ArmorFit, depth: number) => .48 + (depth - .48) * (fit.heavy ? 1 : .82)

export function plateEngraving(fit: ArmorFit, [face, depth]: ChestDesign['engraving'], scale = 1) {
  const [x, y, w, h] = face
  fit.inlay([x * scale, y * scale, w * scale, h * scale], plateDepth(fit, depth))
}
