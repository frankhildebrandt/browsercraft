import { Block as B } from '../../../../block-ids'
import { sculpt } from '../../drawing/sculpt'
import { ROOF, STERN, type Paint } from './plan'
import type { TiltedBuilder } from './tilted-builder'

/** Two stout funnels of different height at the stern, banded in the crawler's stripe. */
export function funnels(p: TiltedBuilder, { plate, stripe }: Paint) {
  for (const [x, height] of [[-4, 7], [4, 5]]) {
    const top = ROOF + height, z0 = STERN + 3
    sculpt(p, [x - 1, ROOF + 1, z0 - 1], [x + 1, top, z0 + 1], (cx, y, cz) => {
      const middle = cx === x && cz === z0
      return middle ? y === top ? B.FunnelCrown : B.BoilerShell : y === top - 1 ? stripe : y === top ? B.HullPlate : plate
    })
  }
}
