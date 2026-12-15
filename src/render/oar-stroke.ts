import { rowingStroke } from 'slop3.js/animation/rowing'

const STROKE_SECONDS = 1.13

export const rowPhase = (time: number) => (time / STROKE_SECONDS) % 1

export const oarStroke = rowingStroke({
  sweep: [-.65, .68],
  lift: [.11, -.62],
  rest: [.1, -.08],
  feather: 2.2,
})
