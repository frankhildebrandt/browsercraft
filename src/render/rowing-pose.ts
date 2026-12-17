import { armReach } from 'slop3.js/three/arm-reach'
import { Vector3, type Object3D } from 'three'

export interface RowingPose { phase: number; grips: readonly [Vector3, Vector3] }

/** Follow the oar grips with a mirrored elbow direction on each side. */
export function rowingHands(model: Object3D) {
  const arms = ['left', 'right'].map((name, index) => {
    const arm = model.getObjectByName(`Arm_${name}`)
    const forearm = model.getObjectByName(`Unterarm_${name}`)
    if (arm && forearm) return armReach(arm, forearm, .18, new Vector3(index ? .8 : -.8, -.63, .2))
  })
  return ({ grips }: RowingPose) => {
    arms[0]?.(grips[0])
    arms[1]?.(grips[1])
  }
}
