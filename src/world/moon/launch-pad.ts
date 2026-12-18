import { Block } from '../block-ids'

export const BOARDING_DISTANCE = 11

export type Place = (x: number, y: number, z: number, block: number) => void

/** All stations have the same clear approach, hazard ring and rocket collision hull. */
export function launchPad(put: Place, land: boolean) {
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) {
    if (Math.abs(x) + Math.abs(z) > 11) continue
    const radius = Math.hypot(x, z)
    const ring = radius > 4.2 && radius < 5.3
    const edge = Math.abs(x) === 7 || Math.abs(z) === 7 || Math.abs(x) + Math.abs(z) === 11
    const surface = ring ? Block.FunnelPlate : edge ? Block.WhiteStrake : radius < 2.5 ? Block.SteelGrating :
      Math.abs(x) === 1 && z > 3 ? Block.IvoryTile : Block.HullPlate
    put(x, 0, z, surface)
    if (!land) put(x, -1, z, edge ? Block.AntifoulingPlate : Block.EngineCasting)
    if (Math.abs(x) === 2 && Math.abs(z) === 2) {
      for (let y = 1; y <= 3; y++) put(x, y, z, Block.Rocket)
    }
    if (radius < 1.65) {
      for (let y = 1; y <= (radius < 1 ? 14 : 11); y++) put(x, y, z, Block.Rocket)
    }
  }
  for (let x = -3; x <= 3; x++) for (let z = 8; z <= BOARDING_DISTANCE + 1; z++) {
    const stripe = Math.abs(x) === 3 || z === BOARDING_DISTANCE + 1
    put(x, 0, z, stripe ? Block.WhiteStrake : Math.abs(x) === 1 ? Block.IvoryTile : Block.HullPlate)
    if (!land) put(x, -1, z, Block.EngineCasting)
  }
  for (const x of [-3, 3]) put(x, 1, 8, Block.QuartzLantern)
  for (const x of [-5, 5]) for (const z of [-5, 5]) {
    if (!land) for (let y = -6; y < -1; y++) put(x, y, z, Block.EngineCasting)
    put(x, 1, z, Block.FunnelPlate)
    put(x, 2, z, Block.QuartzLantern)
  }
}

/** Cross the protected harbour channel at deck height, just beyond the pier statues. */
export function pierLink(put: Place, side: number) {
  for (let x = 4; x <= 13; x++) for (let z = BOARDING_DISTANCE - 1; z <= BOARDING_DISTANCE; z++) {
    put(-side * x, 0, z, z < BOARDING_DISTANCE ? Block.TinPlate : Block.WhiteStrake)
    put(-side * x, -1, z, Block.HullPlate)
  }
  for (let x = 5; x <= 10; x++) {
    put(-side * x, 0, BOARDING_DISTANCE - 2, Block.WhiteStrake)
    put(-side * x, 1, BOARDING_DISTANCE - 2, Block.IronFence)
  }
}

/** A braced service mast at the rear corner, clear of the fins and approach apron. */
export function gantry(put: Place, side: number, height: number) {
  for (let y = 1; y <= height; y++) {
    const tier = y === height || y % 4 === 1
    for (const x of [4, 6]) for (const z of [-4, -2]) put(side * x, y, z, tier ? Block.FunnelPlate : Block.WhiteStrake)
    if (tier) {
      for (let x = 4; x <= 6; x++) for (let z = -4; z <= -2; z++) put(x * side, y, z, Block.HullPlate)
      put(3 * side, y, -2, Block.TinPlate)
    } else {
      put(side * 5, y, -3, Block.SteelGrating)
      if (y % 2 === 1) put(side * 5, y, -2, Block.FunnelPlate)
    }
  }
  put(5 * side, height + 1, -3, Block.FrostBeacon)
}
