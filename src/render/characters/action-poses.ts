import type { MotionPose } from './motion-pose'
import { smooth, TAU } from './motion-pose'
import type { MotionProfile } from './motion-profiles'
import { hipsHeight } from './rig-dimensions'

/** Height of the hip joint of a seated figure above the seat. */
const SEATED_HIPS = .1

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
  const release = Math.sin(Math.PI * phase)
  // Cock the wrist after the elbow lifts, then let it follow the blow.
  const wristLoad = phase < .41 ? smooth(phase / .41) : 1 - smooth(Math.min(1, (phase - .41) / .18))
  tool.hand[0] = -.24 * wristLoad + .17 * hit * release
  tool.hand[2] = -.09 * wristLoad + .06 * hit * release
  balance.arm[0] += .51 * hit - .29 * windup
  balance.arm[2] += .16 * (windup + hit)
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

export function glidePose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const sway = Math.sin(phase * TAU)
  pose.torso[0] += .12 + profile.twist * .12
  pose.torso[2] = sway * (.02 + profile.roll * .24)
  for (const limb of pose.limbs) {
    limb.arm[0] = -.64 - profile.swing * .12 + sway * .043 * limb.side
    limb.arm[2] = limb.side * (.50 + profile.armSpace)
    limb.forearm[0] = -1.00 - profile.elbow * .4
    limb.thigh[0] = -.40 - profile.lift * .37
    limb.shin[0] = .63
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

/**
 * Sit with the hips on the figure's own origin, the thighs level, the shins hanging and the hands on the knees.
 * The folk keep their bearing: how far they slouch, how wide they set their knees and where the hands lie.
 */
export function sitPose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const breath = Math.sin(phase * TAU)
  pose.offset[1] = SEATED_HIPS - hipsHeight + .006 * breath
  pose.torso[0] = profile.lean * .5 - .04 + .012 * breath
  pose.head[0] = -pose.torso[0] * .6
  for (const limb of pose.limbs) {
    limb.thigh[0] = -1.48 - pose.torso[0]
    limb.thigh[1] += limb.side * profile.roll * .6
    limb.shin[0] = 1.48 - profile.lift * .5
    limb.arm[0] = -.52 - pose.torso[0] - profile.swing * .12
    limb.arm[2] = limb.side * (.10 + profile.armSpace)
    limb.forearm[0] = -.82
  }
}
