import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { sculpt } from '../../drawing/sculpt'
import { BOW, STERN } from './plan'
import type { TiltedBuilder } from './tilted-builder'

const AXLE = 3.5
const REAR = STERN - 2
const FRONT = BOW + 2
const INNER = 6
const OUTER = 9

/** Distance from the line between the two end wheels. */
function fromAxles(y: number, z: number) {
  return Math.hypot(Math.max(0, REAR + 3 - z, z - FRONT + 3), y - AXLE)
}

/** Belt, road wheels and the plate behind them lie on three planes, so the running gear has depth. */
function runningGear(x: number, y: number, z: number) {
  const reach = fromAxles(y, z)
  if (reach > 3.2) return
  if (reach > 2.2) return (z + (y > AXLE ? 0 : 1)) % 3 ? B.HullPlate : B.GraphiteClinker
  const wheel = Math.hypot(((z - REAR) % 5 + 5) % 5 - 3, y - 3)
  if (Math.abs(x) === OUTER) return wheel < .5 ? B.FunnelPlate : undefined
  if (Math.abs(x) === OUTER - 1) return wheel < 1.6 ? B.EngineCasting : undefined
  return B.BoilerShell
}

/** Two broad tracks carry the hull. */
export function tracks(p: TiltedBuilder) {
  for (const side of [-1, 1]) {
    const [from, to] = side < 0 ? [-OUTER, -INNER] : [INNER, OUTER]
    sculpt(p, [from, 1, REAR], [to, 6, FRONT], runningGear)
  }
}

/** A torn belt: links are missing at the tail and lie in a ragged line behind the crawler. */
export function tornTrack(p: TiltedBuilder, site: IslandPrefab, side: number) {
  const [from, to] = side < 0 ? [-OUTER, -INNER] : [INNER, OUTER]
  p.box(from, 4, REAR, to, 6, REAR + 4, B.Air)
  for (let z = REAR - 5; z < REAR + 1; z++) {
    const skew = side * Math.round((REAR - z) * .4 + site.roll(70, z))
    p.box(from + skew, 1, z, to + skew, 1, z, z % 2 ? B.HullPlate : B.GraphiteClinker)
  }
}
