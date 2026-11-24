import { Euler, Quaternion, Vector3 } from 'three'
import type { LimbPose, MotionPose } from './motion-pose'
import { smooth, TAU } from './motion-pose'
import type { MotionProfile } from './motion-profiles'

// Catch, pull, release and bent-elbow recovery, followed by the next catch.
const frontCrawl = [
  [0, -2.43, .15, .14],
  [.22, -1.64, .23, .63],
  [.47, -.35, .20, .49],
  [.68, -.84, .95, .97],
  [.84, -1.98, .69, .58],
  [1, -2.43, .15, .14],
] as const

const alongBody = new Vector3(0, 1, 0)

/** Roll each trunk section around the swimmer's long axis and keep the head lifted. */
function floatBody(pose: MotionPose, profile: MotionProfile, beat: number) {
  const sweeping = profile.swim === 'sweep'
  const paddling = profile.swim === 'paddle'
  const wave = Math.sin(beat)
  const hipRoll = Math.sin(beat - .49) * (sweeping ? 0 : .068 + profile.roll * .35)
  const chestRoll = wave * (sweeping ? 0 : (paddling ? .21 : .31) + profile.roll * .50)
  const pitch = (sweeping ? 1.01 : .78) + profile.lean * .24 + wave * .032
  const euler = new Euler(pitch, 0, 0, 'YXZ')
  const torso = new Quaternion().setFromEuler(euler)
    .multiply(new Quaternion().setFromAxisAngle(alongBody, hipRoll))
  euler.setFromQuaternion(torso)
  pose.torso = [euler.x, euler.y, euler.z]
  pose.upperBody = [sweeping ? .042 * Math.sin(beat - .32) : .018, chestRoll - hipRoll, 0]
  pose.offset[1] = .104 + .034 * Math.sin(beat - .20)

  const chest = new Quaternion().setFromEuler(euler.set(...pose.upperBody, 'YXZ'))
  const look = new Quaternion().setFromEuler(euler.set(.16 - wave * .04, chestRoll * .38, 0, 'YXZ'))
  euler.setFromQuaternion(torso.multiply(chest).invert().multiply(look))
  pose.head = [euler.x, euler.y, euler.z]
}

/** Alternate the extended catch with a short pull and a bent recovery outside the torso. */
function crawlArm(limb: LimbPose, profile: MotionProfile, phase: number) {
  const step = (phase + (limb.side < 0 ? .75 : .25)) % 1
  const end = frontCrawl.findIndex(([start]) => start > step)
  const [start, pitch, spread, elbow] = frontCrawl[end - 1]
  const [finish, nextPitch, nextSpread, nextElbow] = frontCrawl[end]
  const blend = smooth((step - start) / (finish - start))
  const paddling = profile.swim === 'paddle'
  const swing = pitch + (nextPitch - pitch) * blend
  limb.arm[0] = -1.14 + (swing + 1.28) * (paddling ? .59 : .92 + profile.swing * .15)
  limb.arm[2] = limb.side * (spread + (nextSpread - spread) * blend) * (paddling ? .56 : 1)
  limb.forearm[0] = -(elbow + (nextElbow - elbow) * blend) * (paddling ? .76 : 1) - profile.elbow * .22
}

function sweepArm(limb: LimbPose, beat: number) {
  const reach = .5 + .5 * Math.cos(beat - .65)
  const sweep = .5 + .5 * Math.sin(beat - 1.05)
  limb.arm[0] = -1.04 - 1.20 * reach
  limb.arm[2] = limb.side * (.13 + .96 * sweep)
  limb.forearm[0] -= .13 + .57 * sweep
}

/** Drive the kick from the hip, then pass the motion down the knee and ankle. */
function kickLeg(limb: LimbPose, profile: MotionProfile, beat: number) {
  const sweeping = profile.swim === 'sweep'
  const cadence = sweeping ? 1 : profile.swim === 'paddle' ? 2 : 3
  const opposite = !sweeping && limb.side > 0 ? Math.PI : 0
  const kick = beat * cadence + opposite - limb.side * profile.uneven * .49
  limb.thigh[0] = .082 + Math.sin(kick) * (.12 + profile.lift * .54)
  limb.shin[0] = .095 + Math.max(0, Math.sin(kick - .93)) * (sweeping ? .41 : .32)
  limb.foot[0] = .18 + Math.sin(kick - 1.47) * .13
}

/** Swim with an alternating reach, a shorter paddle, or a synchronous reef sweep. */
export function swimPose(pose: MotionPose, profile: MotionProfile, phase: number) {
  const beat = phase * TAU
  floatBody(pose, profile, beat)
  for (const limb of pose.limbs) {
    if (profile.swim === 'sweep') sweepArm(limb, beat)
    else crawlArm(limb, profile, phase)
    kickLeg(limb, profile, beat)
  }
}
