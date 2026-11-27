import type { Box } from '../../../geometry'
import { ArchitecturalBlock, Slab, type ArchitectureForm } from '../../../families/architectural-block'

/** Thin courses stacked through a height band. Each course covers the cell, so a player can stand on it. */
export function courses(y0: number, y1: number): Box[] {
  const span = y1 - y0
  const count = span > .6 ? 6 : span > .3 ? 3 : 2
  const thick = span / (count * 1.45)
  const boxes: Box[] = []
  for (let i = 0; i < count; i++) {
    const y = y0 + (span - thick) * (i / (count - 1))
    const inset = (i % 2) * .04
    boxes.push([[inset, y, inset], [1 - inset, y + thick, 1 - inset]])
  }
  return boxes
}

/** Planks with a hairline gap. The gaps are narrower than a player, so the deck still carries weight. */
export function planks(y0: number, y1: number): Box[] {
  const boxes: Box[] = []
  for (let i = 0; i < 4; i++) {
    const x = i * .25
    boxes.push([[x + .015, y0, .02], [x + .235, y1, .98]])
  }
  return boxes
}

const halfBands = [courses(0, .5), courses(.5, 1), courses(0, 1)]
const quarterBands = [0, 1, 2, 3].map(band => courses(band * .25, (band + 1) * .25))

export function layeredHalf(layers: (y0: number, y1: number) => Box[]): ArchitectureForm {
  const bands = [layers(0, .5), layers(.5, 1), layers(0, 1)]
  return {
    kind: 'slab', states: 3, output: 6, suffix: 'halbblock',
    boxes: ({ direction }) => bands[direction] ?? halfBands[0],
    coversFace: (direction, [, dy]) => dy !== 0 && (direction === Slab.Full || direction === (dy > 0 ? Slab.Lower : Slab.Upper)),
  }
}

export function layeredQuarter(layers: (y0: number, y1: number) => Box[]): ArchitectureForm {
  const bands = [0, 1, 2, 3].map(band => layers(band * .25, (band + 1) * .25))
  return {
    kind: 'quarter', states: 4, output: 4, suffix: 'viertelblock',
    boxes: ({ direction }) => bands[direction] ?? quarterBands[0],
    coversFace: (direction, [, dy]) => dy > 0 ? direction === 0 : dy < 0 && direction === 3,
  }
}

/** A half whose full state stays open between the courses instead of turning into a solid cube. */
export class OpenCourse extends ArchitecturalBlock {
  override stateAt(offset: number) {
    if (this.form === 'slab' && offset === Slab.Full) return this.secondaryState(offset, { dropCount: 2 })
    return super.stateAt(offset)
  }
}
