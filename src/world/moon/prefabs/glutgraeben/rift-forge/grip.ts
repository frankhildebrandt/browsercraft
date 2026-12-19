import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { approach } from '../../drawing/approach'
import { disc } from '../../drawing/disc'
import { anatomy, hand, type HandStone } from '../hand'
import { inLimb, type Joint } from '../limb'
import { palmLines } from '../palm-lines'
import { WRIST } from './plan'
import { pathLadders } from './way-out'

interface Grip extends HandStone { readonly melt: number; readonly thumb: 1 | -1; readonly torn: boolean }

const RING = 2, LITTLE = 3

/** One stone hand on the bank at positive Z. Chains run from its fingertips to the deck, a gate leads through its wrist. */
export function grip(p: PrefabBuilder, { melt, thumb, torn, ...stone }: Grip) {
  const { palm, fingers } = anatomy(thumb, 1)
  footing(p, palm, stone.skin)
  band(p, fingers[RING])
  hand(p, { ...stone, thumb, scale: 1 })
  palmLines(p, { thumb, scale: 1, glow: melt })
  for (const [i, digit] of fingers.entries()) chain(p, digit[digit.length - 1], torn && i === LITTLE)
  approach(p, { from: WRIST.back + 1, level: 0, paving: B.BasaltBricks, stairs: B.BasaltStairs, footing: B.BasaltBricks, half: 2 })
  pathLadders(p)
  gate(p)
}

/** Let the wrist grow out of the bank, however low the rock lies beneath it. Its last row is as wide as the one before. */
function footing(p: PrefabBuilder, palm: readonly (readonly Joint[])[], skin: number) {
  for (let x = -6; x <= 6; x++) for (let z = WRIST.front; z <= WRIST.back; z++) {
    if (palm.some(bone => inLimb(bone, x, 0, Math.min(z, WRIST.back - 1)))) p.post(x, 0, z, skin)
  }
}

/** A flat copper ring on the finger that bore the hammer. */
function band(p: PrefabBuilder, [, [x, y, z, radius]]: readonly Joint[]) {
  p.place(ring => disc(ring, Math.ceil(radius), 0, B.BeatenCopper, 2), [Math.round(x), y, Math.round(z)], undefined)
}

/** A thimble and an anchor chain down to the rim of the deck; a torn chain ends in mid-air. */
function chain(p: PrefabBuilder, [x, y, z]: Joint, torn: boolean) {
  const top = Math.ceil(y) - 2
  p.cell(x, top + 1, z, B.BeatenCopper)
  p.box(x, torn ? top - 4 : 1, z, x, top, z, B.AnchorChain)
}

/** A passage three blocks wide and four high, framed in scorched stone and lit on both sides. */
function gate(p: PrefabBuilder) {
  p.box(-2, 1, WRIST.back, 2, 5, WRIST.back, B.ScorchedKeystone)
  p.box(-1, 1, WRIST.front - 1, 1, 4, WRIST.back, B.Air)
  p.box(-1, 0, WRIST.front, 1, 0, WRIST.back, B.BasaltBricks)
  p.cell(0, 4, WRIST.front + 3, B.HangingLantern)
  for (const x of [-3, 3]) p.cell(x, 4, WRIST.back + 1, B.HangingLantern)
}
