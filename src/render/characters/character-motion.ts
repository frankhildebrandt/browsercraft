import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three'
import type { Appearance } from '../../characters/appearance'
import { folk } from '../../characters/catalog'
import type { FolkId } from '../../characters/catalog'
import type { Motion } from '../../multiplayer/protocol'
import { flyPose, jumpPose, rowPose, swimPose, workPose } from './action-poses'
import type { MotionPose } from './motion-pose'
import { neutralPose, sideNames } from './motion-pose'
import type { MotionProfile } from './motion-profiles'
import { motionProfile } from './motion-profiles'
import { hipsHeight } from './rig-dimensions'
import { idlePose, stridePose } from './stride-pose'

export type CharacterMotion = Motion | 'Work' | 'Row'

export const motionNames = {
  Idle: 'Stand', Walk: 'Gehen', Run: 'Laufen', Jump: 'Springen', Swim: 'Schwimmen',
  Fly: 'Fliegen', Work: 'Arbeiten', Row: 'Rudern',
} as const satisfies Record<CharacterMotion, string>

export const characterMotions = Object.keys(motionNames) as CharacterMotion[]

type PoseWriter = (pose: MotionPose, profile: MotionProfile, phase: number) => void

const poseWriters: Record<CharacterMotion, PoseWriter> = {
  Idle: idlePose,
  Walk: (pose, profile, phase) => stridePose(pose, profile, phase, false),
  Run: (pose, profile, phase) => stridePose(pose, profile, phase, true),
  Jump: jumpPose,
  Swim: swimPose,
  Fly: flyPose,
  Work: workPose,
  Row: rowPose,
}

function motionDuration(motion: CharacterMotion, p: MotionProfile) {
  switch (motion) {
    case 'Idle': return 2.4 + 1.7 * p.cycle
    case 'Walk': return p.cycle
    case 'Run': return p.cycle * (.72 - p.lift * .21)
    case 'Jump': return .61 + p.cycle * .17
    case 'Swim': return p.swim === 'sweep' ? 1.37 : .76 + p.cycle * .34
    case 'Fly': return 1.21 + p.cycle * .48
    case 'Work': return .43
    case 'Row': return 1.24
  }
}

function bakeClip(motion: CharacterMotion, profile: MotionProfile) {
  const duration = motionDuration(motion, profile)
  const steps = Math.max(14, Math.ceil(duration * 28))
  const times = Array.from({ length: steps + 1 }, (_, index) => index / steps * duration)
  const poses = times.map((_, index) => {
    const pose = neutralPose(profile)
    poseWriters[motion](pose, profile, index / steps)
    return pose
  })
  const euler = new Euler()
  const quaternion = (angles: MotionPose['torso']) => new Quaternion().setFromEuler(euler.set(...angles, 'YXZ'))
  const rotation = (name: string, channels: (pose: MotionPose) => MotionPose['torso']) =>
    new QuaternionKeyframeTrack(name + '.quaternion', times, poses.flatMap(pose => quaternion(channels(pose)).toArray()))
  const pelvis = new Vector3(0, hipsHeight, 0), offset = new Vector3(), rotated = new Vector3()
  const position = new VectorKeyframeTrack('Koerper.position', times, poses.flatMap(pose =>
    offset.set(...pose.offset).add(pelvis).sub(rotated.copy(pelvis).applyQuaternion(quaternion(pose.torso))).toArray()))
  const tracks = [
    position, rotation('Koerper', p => p.torso), rotation('Oberkoerper', p => p.upperBody), rotation('Kopf', p => p.head),
  ]
  for (const [index, side] of sideNames.entries()) {
    tracks.push(rotation(`Arm_${side}`, p => p.limbs[index].arm), rotation(`Unterarm_${side}`, p => p.limbs[index].forearm),
      rotation(`Bein_${side}`, p => p.limbs[index].thigh), rotation(`Stiefel_${side}`, p => p.limbs[index].shin))
  }
  return new AnimationClip(motion, duration, tracks)
}

type ClipMap = Partial<Record<CharacterMotion, AnimationClip>>
const cache = new Map<FolkId, [ClipMap, ClipMap]>()

/** All custom rigs can share the same cached clips for their folk and presentation. */
export function characterMotionClip({ features }: Appearance, motion: CharacterMotion) {
  const anatomy = folk[features.folk].anatomy
  let variants = cache.get(anatomy)
  if (!variants) {
    variants = [{}, {}]
    cache.set(anatomy, variants)
  }
  const clips = variants[features.presentation]
  return clips[motion] ??= bakeClip(motion, motionProfile(anatomy, features.presentation))
}
