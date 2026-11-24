import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { LimbPose, MotionPose } from './motion-pose'
import { smooth } from './motion-pose'
import { ankleHeight, hipsHeight, lowerLegLength, outsoleCenterZ, outsoleDepth, upperLegLength } from './rig-dimensions'

export interface StrideFit {
  hipOffset: number
  footSize: number
}

/** Ease through heel contact, flat support, toe push-off and swing recovery. */
export function strideAnklePitch(step: number, support: number, running: boolean) {
  const landing = running ? -.06 : -.23
  const pushOff = running ? .57 : .43
  if (step >= support) {
    const swing = (step - support) / (1 - support)
    return pushOff + (landing - pushOff) * smooth(Math.min(1, swing / .8))
  }
  const stance = step / support
  const heelRock = 1 - smooth(Math.min(1, stance / .24))
  const forefootRock = smooth(Math.max(0, (stance - .57) / .43))
  return landing * heelRock + pushOff * forefootRock
}

/** Place the lowest part of the rolling sole, then solve the two links to its ankle. */
export function solveStrideLeg(limb: LimbPose, pose: MotionPose, fit: StrideFit, rise: number, reach: number, pitch: number) {
  const euler = new Euler()
  const pelvis = new Quaternion().setFromEuler(euler.set(...pose.torso, 'YXZ'))
  const foot = new Quaternion().setFromEuler(euler.set(pitch, limb.thigh[1], 0, 'YXZ'))
  const hipX = limb.side * fit.hipOffset
  // These points share the outsole proportions of both feet in the model.
  const contactZ = outsoleCenterZ + Math.sign(pitch) * outsoleDepth * .5 * fit.footSize
  const sole = new Vector3(0, -ankleHeight, contactZ).applyQuaternion(foot)
  const hip = new Vector3(hipX, 0, 0).applyQuaternion(pelvis)
    .add(new Vector3(...pose.offset)).add(new Vector3(0, hipsHeight, 0))
  const ankleFromHip = new Vector3(hipX, rise - sole.y, reach + contactZ - sole.z)
    .sub(hip).applyQuaternion(pelvis.clone().invert())
  const distance = Math.max(upperLegLength - lowerLegLength + .001,
    Math.min(upperLegLength + lowerLegLength - .001, ankleFromHip.length()))
  const bend = Math.PI - Math.acos((upperLegLength ** 2 + lowerLegLength ** 2 - distance ** 2) / (2 * upperLegLength * lowerLegLength))
  const thighAngle = Math.acos((upperLegLength ** 2 + distance ** 2 - lowerLegLength ** 2) / (2 * upperLegLength * distance))
  const down = ankleFromHip.normalize()
  const right = new Vector3(0, 0, 1).cross(down).normalize()
  const forward = new Vector3().crossVectors(down, right)
  const upThigh = down.multiplyScalar(-Math.cos(thighAngle)).addScaledVector(forward, -Math.sin(thighAngle))
  const thighForward = new Vector3().crossVectors(right, upThigh)
  const thigh = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, upThigh, thighForward))
  euler.setFromQuaternion(thigh)
  limb.thigh = [euler.x, euler.y, euler.z]
  limb.shin[0] = bend

  const shin = new Quaternion().setFromEuler(euler.set(bend, 0, 0, 'YXZ'))
  const footLocal = pelvis.multiply(thigh).multiply(shin).invert().multiply(foot)
  euler.setFromQuaternion(footLocal)
  limb.foot = [euler.x, euler.y, euler.z]
}
