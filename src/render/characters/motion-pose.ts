import type { Vec3 } from '../../world/grid'
import type { MotionProfile } from './motion-profiles'

export const TAU = 2 * Math.PI
export const sides = [-1, 1] as const
export const sideNames = ['left', 'right'] as const

export interface LimbPose {
  side: typeof sides[number]
  arm: Vec3
  forearm: Vec3
  hand: Vec3
  thigh: Vec3
  shin: Vec3
  foot: Vec3
}

export function neutralPose(profile: MotionProfile) {
  const limbs = sides.map((side): LimbPose => ({
    side,
    arm: [.035, 0, side * profile.armSpace],
    forearm: [-profile.elbow, 0, 0],
    hand: [0, 0, 0],
    thigh: [0, side * profile.armSpace * .41, 0],
    shin: [0, 0, 0],
    foot: [0, 0, 0],
  }))
  return {
    offset: [0, 0, 0] as Vec3,
    torso: [profile.lean, 0, profile.uneven * .17] as Vec3,
    upperBody: [0, 0, 0] as Vec3,
    head: [-profile.lean * .78, profile.uneven * .13, -profile.uneven * .13] as Vec3,
    limbs,
  }
}

export type MotionPose = ReturnType<typeof neutralPose>

export const smooth = (phase: number) => phase * phase * (3 - 2 * phase)
