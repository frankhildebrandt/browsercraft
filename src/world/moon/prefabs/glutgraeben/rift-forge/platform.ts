import { Block as B } from '../../../../block-ids'
import { inDisc, onOutline } from '../../../../prefabs/island/parts/glass-bud/plan'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { disc, eachInDisc, hoop } from '../../drawing/disc'
import { DECK, WRIST, SHAFT } from './plan'

const onBridge = (x: number) => Math.abs(x) <= 1

/** A round iron deck hung from the fingertips: grating above the embers, slag brick around the fire. */
export function platform(p: PrefabBuilder) {
  clearAbove(p)
  disc(p, DECK - 3, -3, B.BasaltBricks)
  disc(p, DECK - 1, -2, B.BoilerShell)
  disc(p, DECK, -1, B.ScorchedKeystone)
  p.box(-SHAFT - 1, -3, -SHAFT - 1, SHAFT + 1, -1, SHAFT + 1, B.Air)
  disc(p, DECK, 0, B.BasaltBricks)
  eachInDisc(DECK - 1, (x, z) => { if (!inDisc(DECK - 3, x, z)) p.box(x, -3, z, x, 0, z, x % 3 && z % 3 ? B.SteelGrating : B.BoilerShell) })
  disc(p, DECK - 4, 0, B.SlagBrick)
  for (const side of [-1, 1]) bridge(p, side)
  for (const [x, z] of [[0, 7], [0, -7], [7, 0], [-7, 0]]) p.cell(x, -4, z, B.HangingLantern)
  eachInDisc(DECK, (x, z) => { if (onOutline(DECK, x, z) && !onBridge(x)) p.cell(x, 1, z, B.IronFence) })
}

/** Break away rock, and the vents on it, that would lean over the deck and the bridges. */
function clearAbove(p: PrefabBuilder) {
  for (let x = -DECK; x <= DECK; x++) for (let z = -WRIST.front; z <= WRIST.front; z++) {
    const ground = p.ground(x, z)
    if (ground > -4) p.box(x, -3, z, x, Math.max(0, ground + 1), z, B.Air)
  }
}

function bridge(p: PrefabBuilder, side: number) {
  const from = (DECK - 1) * side, to = WRIST.front * side
  p.box(-2, 0, from, 2, 0, to, B.BasaltBricks)
  p.box(-1, 0, from, 1, 0, to, B.SteelGrating)
  p.box(-2, -1, from, 2, -1, to, B.ScorchedKeystone)
  p.box(-1, -1, from, 1, -1, to, B.Air)
  for (const x of [-2, 2]) p.box(x, 1, (DECK + 1) * side, x, 1, to, B.IronFence)
}

/** Metal that ran over the rim long ago and froze in the air, still bright inside. */
export function frozenPour(p: PrefabBuilder, melt: number) {
  for (const z of [-DECK, DECK]) for (const x of [-3, 3]) drip(p, x, z, 4 + Math.round(3 * Math.abs(x + z) / 13), melt)
  drip(p, DECK, 0, 9, melt)
}

function drip(p: PrefabBuilder, x: number, z: number, length: number, melt: number) {
  p.box(x, -length, z, x, 0, z, B.Emberstone)
  p.box(x, -1, z, x, 0, z, melt)
  p.cell(x, -length - 1, z, melt)
}

/** Glowing gutters in the deck: two along each bridge and one across to the anvil. */
export function channels(p: PrefabBuilder, melt: number) {
  for (const x of [-3, 3]) {
    p.box(x, 0, 5, x, 0, DECK, melt)
    p.box(x, 0, -5, x, 0, -DECK, melt)
  }
  p.box(-DECK, 0, 0, -3, 0, 0, melt)
  p.box(6, 0, 0, DECK, 0, 0, melt)
  hoop(p, 6, 0, B.ScorchedKeystone)
}
