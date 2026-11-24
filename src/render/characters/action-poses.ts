import type { MotionPose } from './motion-pose'
import { smooth, TAU } from './motion-pose'
import type { MotionProfile } from './motion-profiles'

export function jumpPose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const tuck = Math.sin(phase * Math.PI) ** .8
  const spring = .48 + profile.lift * 2
  pose.torso[0] += .25 * tuck - .11 * Math.sin(phase * TAU)
  pose.head[0] -= .18 * tuck
  pose.torso[1] = profile.twist * tuck
  for (const limb of pose.limbs) {
    limb.thigh[0] = -(spring + limb.side * .23) * tuck
    limb.shin[0] = (spring + .24 + limb.side * .14) * tuck
    limb.arm[0] = -tuck * (.63 + profile.swing * .85 - limb.side * .26)
    limb.arm[2] += limb.side * .23 * tuck
    limb.forearm[0] -= .64 * tuck
  }
}

export function workPose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const windup = phase < .35 ? smooth(phase / .35) : 1 - smooth(Math.min(1, (phase - .35) / .24))
  const hit = Math.max(0, 1 - Math.abs(phase - .59) / .40)
  pose.torso[0] += hit * (.22 + profile.swing * .18) - windup * .16
  pose.torso[1] = (windup - hit * .73) * (.28 + profile.twist)
  pose.head[0] += hit * .20
  pose.head[1] -= pose.torso[1] * .42
  // The rig's negative X is the character's right, as in the first-person tool view.
  const [tool, balance] = pose.limbs
  tool.arm[0] -= windup * (1.82 + profile.swing * .5) + hit * .58
  tool.arm[1] += .30 * windup
  tool.forearm[0] -= windup * (.74 + profile.elbow) + hit * .13
  balance.arm[0] += .51 * hit - .29 * windup
  balance.arm[2] += .16 * (windup + hit)
}

export function swimPose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const roll = Math.sin(phase * TAU)
  const sweeping = profile.swim === 'sweep'
  const paddling = profile.swim === 'paddle'
  pose.offset[1] = .10 + roll * .045
  pose.torso[0] = (sweeping ? 1.02 : .79) + roll * .052 + profile.lean * .24
  pose.torso[2] = sweeping ? roll * .046 : roll * (.081 + profile.roll)
  pose.head[0] = -.57 - profile.lean * .38 - roll * .079
  for (const limb of pose.limbs) {
    const pull = Math.sin(phase * TAU + (sweeping || limb.side > 0 ? 0 : Math.PI))
    const recovery = Math.cos(phase * TAU + (sweeping || limb.side > 0 ? 0 : Math.PI))
    limb.arm[0] = -(paddling ? 1.02 : 1.44) - pull * (sweeping ? .56 : .81 + profile.swing * .35)
    limb.arm[2] = limb.side * (sweeping ? .70 + recovery * .64 : .23 + recovery * .19)
    limb.forearm[0] -= .18 + Math.max(0, recovery) * .72
    limb.thigh[0] = .32 * (sweeping ? roll : limb.side * roll) + .12
    limb.shin[0] = .12 + Math.max(0, sweeping ? -roll : -pull) * .60
  }
}

export function flyPose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const drift = Math.sin(phase * TAU)
  pose.offset[1] = .055 * drift
  pose.torso[0] = .27 + profile.lean + drift * .046
  pose.torso[2] = drift * profile.roll * .78
  pose.head[0] = -pose.torso[0] * .74
  for (const limb of pose.limbs) {
    limb.arm[0] = -.31 + drift * .13
    limb.arm[2] = limb.side * (.64 + profile.swing * .24 + drift * .09)
    limb.forearm[0] -= .28
    limb.thigh[0] = -.22 + limb.side * drift * .12
    limb.shin[0] = .32 - limb.side * drift * .17
  }
}

export function rowPose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const pull = Math.sin(phase * TAU)
  pose.offset[1] = -.410 + .018 * pull
  pose.torso[0] = .16 + profile.lean * .34 - pull * (.15 + profile.swing * .045)
  pose.head[0] = -pose.torso[0] * .71
  for (const limb of pose.limbs) {
    limb.thigh[0] = -1.25 - pose.torso[0]
    limb.shin[0] = 1.20
    limb.arm[0] = -1.40 + pull * .42
    limb.arm[2] = limb.side * (.36 + profile.armSpace)
    limb.forearm[0] = -.42 - pull * .39
  }
}
