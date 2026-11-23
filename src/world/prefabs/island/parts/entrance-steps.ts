import type { PrefabBuilder } from '../prefab-builder'

/** Follow the terrain from a raised porch until the last step meets the ground. */
export function entranceSteps(p: PrefabBuilder, { width }: { width: 1 | 2 }) {
  for (let step = 1; step <= 10; step++) {
    if (p.ground(0, step) >= -step) {
      if (p.ground(0, step) === -step || p.ground(0, step) === 1 - step) p.access(0, step)
      return
    }
    for (let x = 0; x < width; x++) p.post(x, -step, step, p.palette.wood)
  }
}
