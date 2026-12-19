import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { hand, type HandStone } from '../hand'
import { palmLines } from '../palm-lines'
import { VENT } from './vent'

/** Size beside the hands that carry the forge. */
const SCALE = .8

/** One hand rises from the rock behind the fire and holds its glowing palm towards the visitors. */
export function openHand(p: PrefabBuilder, stone: HandStone) {
  p.place(hand, [0, 0, VENT], { ...stone, thumb: 1, scale: SCALE }, 2)
  p.place(palmLines, [0, 0, VENT], { thumb: 1, scale: SCALE, glow: Block.Emberstone }, 2)
}
