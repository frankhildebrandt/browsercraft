import { wrapAngle } from 'slop3.js/animation/interpolation'
import type { MetroFrame } from '../world/metro/timetable'

type Look = Pick<MetroFrame, 'yaw' | 'pitch'>

/** Carry the player's current look through the change in the wagon's orientation. */
export function turnWithWagon({ yaw, pitch }: { yaw: number; pitch: number }, previous: Look, next: Look) {
  const relativeYaw = yaw - previous.yaw
  const tilt = (next.pitch ?? 0) - (previous.pitch ?? 0)
  const x = -Math.sin(relativeYaw) * Math.cos(pitch)
  const y = Math.sin(pitch)
  const z = -Math.cos(relativeYaw) * Math.cos(pitch)
  const up = y * Math.cos(tilt) - z * Math.sin(tilt)
  const depth = y * Math.sin(tilt) + z * Math.cos(tilt)
  const heading = Math.atan2(-x, -depth) + next.yaw
  return { yaw: wrapAngle(heading),
    pitch: Math.max(-1.55, Math.min(1.55, Math.atan2(up, Math.hypot(x, depth)))) }
}
