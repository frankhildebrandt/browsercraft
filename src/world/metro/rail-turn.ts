import type { RailPoint } from './network'

export interface RailTurn { pivot: RailPoint; from: RailPoint; to: RailPoint; radius: number }

/** Use the same quadratic turn for vehicle positions and both rail heads. */
export function railTurn(track: readonly RailPoint[], index: number, radius: number): RailTurn | undefined {
  const pivot = track[index], from = track[index - 1], to = track[index + 1]
  if (!from || !to || pivot[0] === from[0] && pivot[0] === to[0] || pivot[1] === from[1] && pivot[1] === to[1]) return
  return { pivot, from, to, radius: Math.min(radius, Math.hypot(pivot[0] - from[0], pivot[1] - from[1]) / 2,
    Math.hypot(pivot[0] - to[0], pivot[1] - to[1]) / 2) }
}

export function pointOnTurn({ from, pivot, to, radius }: RailTurn, t: number) {
  const a = radius * (1 - t) ** 2, b = radius * t ** 2
  return [
    pivot[0] + Math.sign(from[0] - pivot[0]) * a + Math.sign(to[0] - pivot[0]) * b + .5,
    pivot[1] + Math.sign(from[1] - pivot[1]) * a + Math.sign(to[1] - pivot[1]) * b + .5,
  ] as RailPoint
}

export const metroTurnRadius = (threeWagons?: true) => threeWagons ? 2.5 : 2.25
