import { CameraShake as Shake, shakeAt } from 'slop3.js/camera/shake'

/** Distance in blocks beyond which a blast does not shake the camera. */
const SHAKE_REACH = 48
/** Largest camera offset in blocks, right beside a blast. */
const MAX_SHAKE = .32
/** Share of the shake left after one second. */
const DECAY = .015

/** How strongly a blast at `distance` blocks shakes the camera, as its largest offset in blocks. */
export const shakeFor = (distance: number) => shakeAt(distance, SHAKE_REACH, MAX_SHAKE)

/** Use the same amplitude and decay for every island. */
export class CameraShake extends Shake {
  constructor() { super({ maximum: MAX_SHAKE, decay: DECAY }) }
}
