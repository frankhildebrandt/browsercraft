import { PoseTracks } from 'slop3.js/three/pose-tracks'
import { AnimationClip, NumberKeyframeTrack, VectorKeyframeTrack, type KeyframeTrack } from 'three'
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
  const samples = new PoseTracks(duration, steps, phase => {
    const pose = neutralPose(profile)
    poseWriters[motion](pose, profile, phase, fit)
    return pose
  })
  const { times, poses } = samples
  const tracks: KeyframeTrack[] = [
    samples.pivot('Koerper', [0, hipsHeight, 0], p => p.offset, p => p.torso),
    samples.rotation('Koerper', p => p.torso), samples.rotation('Oberkoerper', p => p.upperBody),
    samples.rotation('Kopf', p => p.head),
  ]
  for (const [index, side] of sideNames.entries()) {
    tracks.push(samples.rotation(`Arm_${side}`, p => p.limbs[index].arm), samples.rotation(`Unterarm_${side}`, p => p.limbs[index].forearm),
      samples.rotation(`Hand_${side}`, p => p.limbs[index].hand), samples.rotation(`Bein_${side}`, p => p.limbs[index].thigh),
      samples.rotation(`Stiefel_${side}`, p => p.limbs[index].shin), samples.rotation(`Knie_${side}`, p => [-p.limbs[index].shin[0] * .42, 0, 0]),
      samples.rotation(`Fuss_${side}`, p => p.limbs[index].foot))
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
