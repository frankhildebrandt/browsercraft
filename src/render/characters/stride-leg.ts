import { solveStrideLeg as solve, type StrideFit } from 'slop3.js/three/stride-leg'
import type { LimbPose, MotionPose } from './motion-pose'
import { ankleHeight, hipsHeight, lowerLegLength, outsoleCenterZ, outsoleDepth, upperLegLength } from './rig-dimensions'

export type { StrideFit }

const rig = { ankleHeight, hipsHeight, lowerLegLength, outsoleCenterZ, outsoleDepth, upperLegLength, margin: .001 }

export function solveStrideLeg(limb: LimbPose, pose: MotionPose, fit: StrideFit, rise: number, reach: number, pitch: number) {
  solve(rig, limb, pose, fit, rise, reach, pitch)
}
