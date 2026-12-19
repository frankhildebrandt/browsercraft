import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'

/** Local sides in the order shared by the quarter-turn states of stairs, roofs, ladders and furniture. */
export const Side = { front: 0, left: 1, back: 2, right: 3 } as const
type Side = typeof Side[keyof typeof Side]
type Rotated = Pick<PrefabBuilder, 'rotation'>

/** Turn a block towards a local side: stairs rise to it, ladders hang on it, seats lean against it. */
export const turned = (p: Rotated, block: number, side: Side) => block + (p.rotation + side) % 4

/** Turn a pane so that it spans local X, or local Z for a wall on the left or right. */
export const pane = (p: Rotated, block: number, alongZ = false) => block + (p.rotation + Number(alongZ)) % 2

/** A deck chair that faces north on every moon, whichever way its site is turned: that is where the Earth stands. */
export const earthwardChair = (p: PrefabBuilder, x: number, y: number, z: number) => p.cell(x, y, z, Block.DeckChair)
