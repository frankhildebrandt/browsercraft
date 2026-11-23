import type { Vec3 } from './grid'

/** Use each adjoining edge when a path bends around a corner. */
export function trailVerge(path: readonly Vec3[], index: number): readonly (readonly [number, number])[] {
  const [x, , z] = path[index]
  const neighbors = [path[index - 1], path[index + 1]].filter((at): at is Vec3 => Boolean(at))
  const sides: [number, number][] = []
  for (const [nx, , nz] of neighbors) {
    if (nx !== x && !sides.some(([, dz]) => dz === 1)) sides.push([0, 1])
    if (nz !== z && !sides.some(([dx]) => dx === 1)) sides.push([1, 0])
  }
  return sides
}
