import { cablePoint as point, spanPoint as span } from 'slop3.js/geometry/cable'
import type { Vec3 } from '../grid'

/** Height of the running rope above the cabin floor, including room for the downhill roof corner. */
export const CABLEWAY_ROPE_HEIGHT = 5

export interface CablewayRoute {
  id: number
  name: string
  /** Centers of the docked cabins at floor level on the uphill strand. */
  valley: Vec3
  mountain: Vec3
  /** Natural summit block, before building the terminal. */
  summit: Vec3
  /** Attachments on the uphill strand, including both terminals, in travel order. */
  nodes: Vec3[]
  /** Floor blocks leading from the platforms to the valley and summit respectively. */
  approaches?: Vec3[][]
}

export function cablewayYaw(route: CablewayRoute) {
  return Math.atan2(route.mountain[0] - route.valley[0], route.mountain[2] - route.valley[2])
}

export function cablewayOffset([x, y, z]: Vec3, yaw: number, across: number, along = 0): Vec3 {
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  return [x + cos * across + sin * along, y, z - sin * across + cos * along]
}

const sag = { ratio: .026, maximum: 16 }

export const spanPoint = (a: Vec3, b: Vec3, t: number) => span(a, b, t, sag)
export const cablePoint = (route: CablewayRoute, progress: number) => point(route.nodes, progress, sag)
