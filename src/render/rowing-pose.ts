import { Quaternion, Vector3 } from 'three'
import type { Object3D } from 'three'

export interface RowingPose { phase: number; grips: readonly [Vector3, Vector3] }

const rest = new Vector3(0, -1, 0)
const FOREARM = .18

/** Bend the character's existing rigid arms toward the animated oar handles. */
export function rowingHands(model: Object3D) {
  const arms = ['left', 'right'].map((name, index) => ({
    arm: model.getObjectByName(`Arm_${name}`), forearm: model.getObjectByName(`Unterarm_${name}`), side: index ? 1 : -1,
  }))
  const shoulder = new Vector3(), axis = new Vector3(), elbow = new Vector3(), pole = new Vector3(), target = new Vector3()
  const parent = new Quaternion(), scale = new Vector3()
  return ({ grips }: RowingPose) => {
    arms.forEach(({ arm, forearm, side }, index) => {
      if (!arm?.parent || !forearm) return
      arm.getWorldPosition(shoulder)
      const linkScale = arm.getWorldScale(scale).y
      const upper = forearm.position.length() * linkScale
      const lower = FOREARM * linkScale
      axis.copy(grips[index]).sub(shoulder)
      const length = axis.length()
      if (length < .001) return
      axis.multiplyScalar(1 / length)
      const reach = Math.min(upper + lower - .003, Math.max(Math.abs(upper - lower) + .003, length))
      const along = (upper ** 2 - lower ** 2 + reach ** 2) / (2 * reach)
      arm.parent.getWorldQuaternion(parent)
      pole.set(side * .8, -.63, .2).applyQuaternion(parent)
      pole.addScaledVector(axis, -pole.dot(axis)).normalize()
      elbow.copy(axis).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)))
      arm.quaternion.setFromUnitVectors(rest, target.copy(elbow).normalize().applyQuaternion(parent.invert()))
      arm.getWorldQuaternion(parent)
      target.copy(axis).multiplyScalar(reach).sub(elbow).normalize().applyQuaternion(parent.invert())
      forearm.quaternion.setFromUnitVectors(rest, target)
    })
  }
}
