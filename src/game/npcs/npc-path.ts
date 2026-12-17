import { findPath as route, wanderPath as wander, type WalkArea, type StandHeight } from 'slop3.js/navigation/walk'
import type { BlockReader, Vec3 } from '../../world/grid'
import { standHeight } from './npc-ground'

export type { WalkArea } from 'slop3.js/navigation/walk'

const stands = (read: BlockReader): StandHeight => (x, z, y) => standHeight(read, x, z, y)

export function findPath(read: BlockReader, from: Vec3, to: Vec3, area: WalkArea) {
  return route(stands(read), from, to, area)
}

export function wanderPath(read: BlockReader, from: Vec3, area: WalkArea, roll: number, minDistance: number) {
  return wander(stands(read), from, area, roll, minDistance)
}
