import { AnimationClip, Euler, NumberKeyframeTrack, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three'
import type { Appearance } from '../../characters/appearance'
import { folk } from '../../characters/catalog'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import type { Motion } from '../../multiplayer/protocol'
import { flyPose, glidePose, jumpPose, rowPose, sitPose, workPose } from './action-poses'
import { characterBuild } from './character-build'
import { capeGoal, capeTargetName, wearsMovingCape } from './cape-motion'
import type { MotionPose } from './motion-pose'
import { neutralPose, sideNames } from './motion-pose'
import type { MotionProfile } from './motion-profiles'
import { motionProfile } from './motion-profiles'
import { hipsHeight, legSideOffset } from './rig-dimensions'
import type { StrideFit } from './stride-leg'
import { idlePose, stridePose } from './stride-pose'
import { swimPose } from './swim-pose'
import { apronMeshName, apronPose, isApron } from './tailored-waist'

export type CharacterMotion = Motion | 'Work' | 'Row' | 'Glide' | 'Sit'

export const motionNames = {
  Idle: 'Stand', Walk: 'Gehen', Run: 'Laufen', Jump: 'Springen', Swim: 'Schwimmen',
  Fly: 'Fliegen', Glide: 'Gleiten', Work: 'Arbeiten', Row: 'Rudern', Sit: 'Sitzen',
} as const satisfies Record<CharacterMotion, string>

export const characterMotions = Object.keys(motionNames) as CharacterMotion[]

type PoseWriter = (pose: MotionPose, profile: MotionProfile, phase: number, fit: StrideFit) => void

const poseWriters: Record<CharacterMotion, PoseWriter> = {
  Idle: idlePose,
  Walk: (pose, profile, phase, fit) => stridePose(pose, profile, phase, false, fit),
  Run: (pose, profile, phase, fit) => stridePose(pose, profile, phase, true, fit),
  Jump: jumpPose,
  Swim: swimPose,
  Fly: flyPose,
  Glide: glidePose,
  Work: workPose,
  Row: rowPose,
  Sit: sitPose,
}

function motionDuration(motion: CharacterMotion, p: MotionProfile) {
  switch (motion) {
    case 'Idle': return 2.4 + 1.7 * p.cycle
    case 'Walk': return p.cycle
    case 'Run': return p.cycle * (.72 - p.lift * .21)
    case 'Jump': return .61 + p.cycle * .17
    case 'Swim': return p.swim === 'sweep' ? 1.37 : .76 + p.cycle * .34
    case 'Fly': return 1.21 + p.cycle * .48
    case 'Glide': return 1.7
    case 'Work': return .43
    case 'Row': return 1.24
    case 'Sit': return 3.6
  }
}

function bakeClip(motion: CharacterMotion, profile: MotionProfile, fit: StrideFit, cape: boolean, apron: boolean) {
  const duration = motionDuration(motion, profile)
  const steps = Math.max(14, Math.ceil(duration * 28))
  const times = Array.from({ length: steps + 1 }, (_, index) => index / steps * duration)
  const poses = times.map((_, index) => {
    const pose = neutralPose(profile)
    poseWriters[motion](pose, profile, index / steps, fit)
    return pose
  })
  const euler = new Euler()
  const quaternion = (angles: MotionPose['torso']) => new Quaternion().setFromEuler(euler.set(...angles, 'YXZ'))
  const rotation = (name: string, channels: (pose: MotionPose) => MotionPose['torso']) =>
    new QuaternionKeyframeTrack(name + '.quaternion', times, poses.flatMap(pose => quaternion(channels(pose)).toArray()))
  const pelvis = new Vector3(0, hipsHeight, 0), offset = new Vector3(), rotated = new Vector3()
  const position = new VectorKeyframeTrack('Koerper.position', times, poses.flatMap(pose =>
    offset.set(...pose.offset).add(pelvis).sub(rotated.copy(pelvis).applyQuaternion(quaternion(pose.torso))).toArray()))
  const tracks: (VectorKeyframeTrack | QuaternionKeyframeTrack | NumberKeyframeTrack)[] = [
    position, rotation('Koerper', p => p.torso), rotation('Oberkoerper', p => p.upperBody), rotation('Kopf', p => p.head),
  ]
  for (const [index, side] of sideNames.entries()) {
    // The cap shares the knee bend between the thigh and the shin.
    tracks.push(rotation(`Arm_${side}`, p => p.limbs[index].arm), rotation(`Unterarm_${side}`, p => p.limbs[index].forearm),
      rotation(`Hand_${side}`, p => p.limbs[index].hand), rotation(`Bein_${side}`, p => p.limbs[index].thigh),
      rotation(`Stiefel_${side}`, p => p.limbs[index].shin), rotation(`Knie_${side}`, p => [-p.limbs[index].shin[0] * .42, 0, 0]),
      rotation(`Fuss_${side}`, p => p.limbs[index].foot))
  }
  if (cape) tracks.push(new VectorKeyframeTrack(capeTargetName + '.position', times,
    times.flatMap(time => capeGoal(motion, time / duration))))
  if (apron) {
    const amounts = poses.map(apronPose)
    for (const channel of [0, 1, 2] as const) tracks.push(new NumberKeyframeTrack(
      `${apronMeshName}.morphTargetInfluences[${channel}]`, times, amounts.map(values => values[channel])))
  }
  return new AnimationClip(motion, duration, tracks)
}

const cache = new Map<string, AnimationClip>()

/** Share clips by folk and presentation, accounting for leg widths when calculating foot placement. */
export function characterMotionClip({ features, gear }: Appearance, motion: CharacterMotion) {
  const anatomy = folk[features.folk].anatomy
  const stride = motion === 'Walk' || motion === 'Run'
  const cape = wearsMovingCape(gear.back)
  const apron = isApron(bodyGearVariant('waist', gear.waist.piece)?.id)
  const key = `${anatomy}/${features.presentation}/${motion}/${stride ? features.body : ''}/${cape}/${apron}`
  const cached = cache.get(key)
  if (cached) return cached
  const build = characterBuild(features)
  const clip = bakeClip(motion, motionProfile(anatomy, features.presentation), { hipOffset: build.hips * legSideOffset, footSize: build.leg }, cape, apron)
  cache.set(key, clip)
  return clip
}
