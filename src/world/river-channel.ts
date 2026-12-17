import { RiverChannel as Channel, riverbed as carve, type RiverSample } from 'slop3.js/terrain/river'
import type { Vec3 } from './grid'
import { WATERLINE } from './ocean'

export type { RiverSample }

export class RiverChannel extends Channel {
  constructor(points: readonly Vec3[], mouthWidth: number) { super(points, mouthWidth, WATERLINE) }
}

export const riverbed = (natural: number, sample: RiverSample) => carve(natural, sample, WATERLINE)
