import { BoxGeometry, CylinderGeometry } from 'three'
import { Block as B } from '../../world/block-ids'
import { finish, join } from '../atlas-model'

/** Throw of the crank pin and length of the connecting rod, in blocks. */
export const CRANK_THROW = .3
export const ROD_LENGTH = 2.3
/** Height of the shaft centre above the floor of the crank block. */
export const SHAFT_HEIGHT = .42

/** Two balanced webs on the shaft with the crank pin between them. The shaft lies along Z. */
export function crankWebs() {
  const parts = [finish(new CylinderGeometry(.09, .09, .7, 8).rotateX(Math.PI / 2).translate(CRANK_THROW, 0, 0), B.BrassPanel)]
  for (const z of [-.3, .3]) {
    parts.push(finish(new CylinderGeometry(.2, .2, .1, 10).rotateX(Math.PI / 2).translate(0, 0, z), B.EngineCasting))
    parts.push(finish(new BoxGeometry(CRANK_THROW + .2, .24, .1).translate(CRANK_THROW / 2, 0, z), B.EngineCasting))
    parts.push(finish(new BoxGeometry(.3, .36, .1).translate(-.2, 0, z), B.EngineCasting))
  }
  return join(parts)
}

/** The connecting rod, hung from the crank pin at its foot. */
export function connectingRod() {
  return join([
    finish(new BoxGeometry(.13, ROD_LENGTH, .16).translate(0, ROD_LENGTH / 2, 0), B.EngineCasting),
    finish(new BoxGeometry(.3, .26, .3), B.BrassPanel),
    finish(new BoxGeometry(.24, .2, .24).translate(0, ROD_LENGTH, 0), B.BrassPanel),
  ])
}

/** Crosshead with its slippers and the piston rod that disappears into the cylinder above. */
export function crosshead() {
  return join([
    finish(new BoxGeometry(.5, .2, .34), B.EngineCasting),
    finish(new CylinderGeometry(.07, .07, 2.8, 8).translate(0, 1.4, 0), B.BrassPanel),
  ])
}
