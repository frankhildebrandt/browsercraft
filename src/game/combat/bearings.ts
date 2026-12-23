import type { Vec3 } from '../../world/grid'
import type { MobFigure } from './mob-roster'

/** Radians a character may look past its target and still use an ability on it; the island allows a little more. */
const FACED = 1.35
const MOST_POINTERS = 5

/** Tells where to turn for a mob: its `angle` clockwise from straight ahead, and whether it is the chosen target. */
export interface Pointer { readonly angle: number; readonly target: boolean }

/** The angle in radians a character at `from` that looks along `yaw` has to turn to the right to look at `to`; negative to the left. */
export function bearing(from: Vec3, yaw: number, to: Vec3) {
  const east = to[0] - from[0], south = to[2] - from[2], sin = Math.sin(yaw), cos = Math.cos(yaw)
  return Math.atan2(east * cos - south * sin, -east * sin - south * cos)
}

/** Point at those of `figures` that are not `seen` on the screen, and first at the `target` also when the character does not face it. */
export function pointers(from: Vec3, yaw: number, figures: readonly MobFigure[], seen: (figure: MobFigure) => boolean, target?: number): Pointer[] {
  return figures.map(figure => ({ angle: bearing(from, yaw, figure.position), target: figure.id === target, seen: seen(figure) }))
    .filter(({ angle, target, seen }) => !seen || target && Math.abs(angle) > FACED)
    .map(({ angle, target }) => ({ angle, target }))
    .sort((a, b) => Number(b.target) - Number(a.target))
    .slice(0, MOST_POINTERS)
}
