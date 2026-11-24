import type { LimbPose, MotionPose } from './motion-pose'
import { smooth, TAU } from './motion-pose'
import type { MotionProfile } from './motion-profiles'
import { hipsHeight, kneeHeight, upperLegLength } from './rig-dimensions'
import { solveStrideLeg, strideAnklePitch } from './stride-leg'
import type { StrideFit } from './stride-leg'

/** Fit two rigid links to a point on the sole in the torso's sagittal plane. */
function plantLeg(limb: LimbPose, pose: MotionPose, rise: number, reach: number) {
  const pitch = pose.torso[0]
  const dy = rise - hipsHeight - pose.offset[1]
  const y = dy * Math.cos(pitch) + reach * Math.sin(pitch)
  const z = -dy * Math.sin(pitch) + reach * Math.cos(pitch)
  const distance = Math.min(hipsHeight - .001, Math.hypot(y, z))
  const thighOffset = Math.acos((distance ** 2 + upperLegLength ** 2 - kneeHeight ** 2) / (2 * distance * upperLegLength))
  const knee = Math.PI - Math.acos((upperLegLength ** 2 + kneeHeight ** 2 - distance ** 2) / (2 * upperLegLength * kneeHeight))
  limb.thigh[0] = Math.atan2(-z, -y) - thighOffset
  limb.shin[0] = knee
}

export function idlePose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const breath = Math.sin(phase * TAU)
  pose.offset[0] = profile.roll * (.20 * breath + profile.uneven * .55)
  pose.offset[1] = -.025 - profile.crouch * .27 + breath * (.007 + profile.lift * .024)
  pose.upperBody[0] = breath * (.026 + profile.sway * .22)
  pose.upperBody[2] = profile.roll * breath * .21
  pose.head[0] -= pose.upperBody[0] * .63
  pose.head[1] += Math.sin(phase * TAU - .9) * (.045 + profile.uneven * .35)
  pose.head[2] -= (pose.torso[2] + pose.upperBody[2]) * .34
  for (const limb of pose.limbs) {
    plantLeg(limb, pose, 0, limb.side * profile.uneven * .12)
    limb.arm[0] += breath * .026 + limb.side * profile.uneven * .22
  }
}

export function stridePose(pose: MotionPose, profile: MotionProfile, phase: number, running: boolean, fit: StrideFit) {
  const wave = Math.sin(phase * TAU)
  const pulse = Math.sin(phase * TAU * 2)
  const stepLead = Math.cos(phase * TAU)
  const support = profile.support - (running ? .17 : 0)
  const reach = profile.reach * (running ? 1.32 : 1)
  // The pelvis dips at weight acceptance in a walk and later at midstance in a run.
  const compression = Math.cos((phase - (running ? support * .45 : 0)) * TAU * 2)
  pose.offset[0] = -wave * profile.roll * (running ? .37 : .56)
  pose.offset[1] = -profile.crouch * (running ? 1.60 : 1) - compression * (running ? .038 + profile.lift * .21 : .014 + profile.lift * .09)
  pose.torso[0] = profile.lean * .27 + (running ? .08 : .035)
  pose.torso[1] = stepLead * profile.twist * (running ? 1.34 : .87)
  pose.torso[2] -= wave * profile.roll * (running ? 1.08 : .80)
  pose.upperBody[0] = profile.lean * .73 + (running ? .10 + profile.crouch * .58 : 0)
  pose.upperBody[1] = -pose.torso[1] * 1.86
  pose.upperBody[2] = wave * profile.roll * (running ? 1.48 : 1.17)
  pose.head[0] = -.78 * (pose.torso[0] + pose.upperBody[0]) + pulse * (running ? .055 : .025)
  pose.head[1] = -.54 * (pose.torso[1] + pose.upperBody[1])
  pose.head[2] -= (pose.torso[2] + pose.upperBody[2]) * .70

  for (const limb of pose.limbs) {
    const step = (phase + (limb.side > 0 ? .5 + profile.uneven * .16 : 0)) % 1
    const swing = Math.max(0, (step - support) / (1 - support))
    const travel = swing ? 2 * smooth(swing) - 1 : 1 - 2 * step / support
    const rise = Math.sin(Math.PI * swing) * profile.lift * (running ? 1.48 : 1)
    solveStrideLeg(limb, pose, fit, rise, travel * reach * (1 - limb.side * profile.uneven * .27), strideAnklePitch(step, support, running))
    limb.arm[0] = travel * profile.swing * (running ? 1.34 : .85) + profile.lean * .30
    limb.arm[2] += limb.side * (.35 + Math.abs(travel)) * profile.roll * (running ? 1.2 : .44)
    limb.forearm[0] -= running ? .50 - travel * .19 : .04 + (1 - travel) * .08
  }
}
