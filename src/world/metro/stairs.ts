import { architectureDirections } from '../../blocks/geometry'
import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { MetroStop, RailPoint } from './network'

export const TRANSFER_LEVEL = 5
export const INTERCHANGE_LEVEL = 24
export const LANDING_LENGTH = 8
export const STRAIGHT_STAIR_START = 6
export const metroTransferLevel = (stop: MetroStop) => stop.transferLevel ?? (stop.interchange === undefined ? TRANSFER_LEVEL : INTERCHANGE_LEVEL)
const RISERS = 8
const materials = [
  { wall: Block.GraniteAshlar, floor: Block.SlateMosaic, step: Block.StoneStairs, lamp: Block.QuartzLantern, roof: Block.CopperPanel, rail: Block.IronFence },
  { wall: Block.FlemishBrick, floor: Block.GlazedTerracotta, step: Block.FlemishStairs, lamp: Block.CopperLantern, roof: Block.Brick, rail: Block.CopperFence },
  { wall: Block.SlateAshlar, floor: Block.BasaltBricks, step: Block.SlateAshlarStairs, lamp: Block.Glow, roof: Block.CopperGrille, rail: Block.IronFence },
  { wall: Block.MarbleTiles, floor: Block.QuartzPillar, step: Block.MarbleStairs, lamp: Block.PaperLantern, roof: Block.QuartzPillar, rail: Block.StoneFence },
]
interface Row { u: number; y: number; low: number; high: number; ascent?: number; light?: true; transfer?: true; cap?: true }

export function stairCell(stop: MetroStop, u: number, y: number, v: number): Vec3 {
  const [x, , z] = stop.shaft
  return stop.axis === 0 ? [Math.floor(x) + u, y, Math.floor(z) + stop.side * v]
    : [Math.floor(x) + stop.side * v, y, Math.floor(z) + u]
}

export function metroStairs(stop: MetroStop) {
  const level = metroTransferLevel(stop)
  const passage = stop.transfer && stop.platformStair === undefined
  const belowStreet = stop.sharedEntrance !== undefined
  const bottom = stop.platform[1], top = belowStreet ? level : stop.entrance[1]
  if (stop.straightStairs) {
    const ascent = stop.axis === 0 ? 3 : 0
    const rows: Row[] = Array.from({ length: top - bottom }, (_, i) =>
      ({ u: STRAIGHT_STAIR_START + i, y: bottom + i, low: -1, high: 1, ascent, light: i % 4 === 1 ? true : undefined }))
    let port: RailPoint | undefined
    if (belowStreet && passage) {
      const end = rows.at(-1)!.u
      for (let i = 1; i <= LANDING_LENGTH; i++) {
        rows.push({ u: end + i, y: top - 1, low: -1, high: 1, transfer: true, light: i === 3 ? true : undefined })
      }
      const [x, , z] = stairCell(stop, end + LANDING_LENGTH, top, 0)
      port = [x, z]
    }
    return { rows, port, bottom: stairCell(stop, 5, bottom, 0) }
  }
  const shared = passage && !belowStreet ? [level, bottom] : [bottom]
  let u = 5, y = top, dir = -1, port: RailPoint | undefined
  let expected = top
  const flights = shared.reduce((total, end) => {
    const count = Math.ceil((expected - end) / RISERS)
    expected = end
    return total + count
  }, 0)
  let lane = flights % 2 === 0 ? 4 : 0
  const rows: Row[] = []
  function addPort(direction: number) {
    const [x, , z] = stairCell(stop, u + direction * LANDING_LENGTH, y, 2)
    port = [x, z]
    for (let length = 1; length <= LANDING_LENGTH; length++) {
      rows.push({ u: u + direction * length, y: y - 1, low: 1, high: 3, transfer: true, light: length % 5 === 0 ? true : undefined })
    }
  }
  if (belowStreet) {
    rows.push({ u, y: level - 1, low: -1, high: 5, light: true })
    addPort(-dir)
  }
  for (const end of shared) {
    const count = Math.ceil((y - end) / RISERS)
    for (let flight = 0; flight < count; flight++) {
      const steps = flight === 0 ? (y - end - 1) % RISERS + 1 : RISERS
      const ascent = architectureDirections.findIndex(([dx, dz]) => stop.axis === 0 ? dx === -dir : dz === -dir)
      for (let i = 1; i <= RISERS; i++) {
        const descending = i <= steps
        rows.push({ u: u + dir * i, y: y - 1, low: lane - 1, high: lane + 1,
          ascent: descending ? ascent : undefined, light: i % 4 === 2 ? true : undefined })
        if (descending) y--
      }
      u += dir * (RISERS + 1)
      rows.push({ u, y: y - 1, low: -1, high: y === bottom ? 1 : 5, light: true })
      if (stop.enclosedStairs && y !== bottom) {
        for (let depth = 1; depth <= 3; depth++) {
          rows.push({ u: u + dir * depth, y: y - 1, low: -1, high: 5, ...(depth === 3 && { cap: true as const }) })
        }
      }
      if (passage && y === level) addPort(dir)
      lane = 4 - lane
      dir *= -1
    }
  }
  return { rows, port, bottom: stairCell(stop, u, y, 0) }
}

export function stampMetroStairs(brush: VoxelBrush, stop: MetroStop, rows: readonly Row[]) {
  const kit = materials[stop.style]
  const box = (a: number, y: number, l: number, b: number, h: number, r: number, block: number) =>
    brush.fill(stairCell(stop, a, y, l), stairCell(stop, b, h, r), block)
  for (const { u, y, low, high } of rows) box(u, y - 1, low - 1, u, y + 4, high + 1, kit.wall)
  for (const { u, y, low, high, cap } of rows) if (!cap) box(u, y + 1, low, u, y + 3, high, Block.Air)
  for (const { u, y, low, high, ascent, light } of rows) {
    box(u, y, low, u, y, high, ascent === undefined ? kit.floor : kit.step + ascent)
    if (light && !stop.wide) box(u, y + 2, low - 1, u, y + 2, low - 1, kit.lamp)
  }
  if (stop.wide) {
    const last = rows.at(-1)!
    const u = stop.straightStairs ? 5 : last.u + Math.sign(last.u - rows[rows.length - 2].u)
    const floor = stop.platform[1] - 1
    const farSide = stop.straightStairs && stop.sharedEntrance !== undefined ? 3 : 7
    box(u, floor, -3, u, floor, farSide, kit.floor)
    box(u, floor + 1, -3, u, floor + 3, farSide, Block.Air)
    for (const { u, y, low, high, light, cap } of rows) if (light && !cap) {
      brush.write(...stairCell(stop, u, y + 4, Math.floor((low + high) / 2)), Block.MetroCeilingLight, existing => existing === kit.wall)
    }
  }
  if (stop.sharedEntrance !== undefined) return
  pavilion(brush, stop)
  if (stop.trailApproach) {
    const floor = stop.entrance[1] - 1
    const end = 10 + stop.trailApproach
    const empty = (id: number) => id === Block.Air || id === Block.Water
    brush.fill(stairCell(stop, 11, floor - 10, 1), stairCell(stop, end, floor - 1, 3), kit.wall, empty)
    box(11, floor, 1, end, floor, 3, kit.floor)
    box(11, floor + 1, 1, end, floor + 3, 3, Block.Air)
  }
}

/** Reopen the shared doorway and carry the passage inlay right up to the stair landing. */
export function openTransferPort(brush: VoxelBrush, stop: MetroStop, rows: readonly Row[], marked: boolean) {
  for (const { u, y, low, high, transfer } of rows) {
    if (!transfer) continue
    brush.fill(stairCell(stop, u, y + 1, low), stairCell(stop, u, y + 3, high), Block.Air)
    if (marked) brush.write(...stairCell(stop, u, y, (low + high) / 2), Block.BrassPanel)
  }
}

function pavilion(brush: VoxelBrush, stop: MetroStop) {
  const kit = materials[stop.style]
  const floor = stop.entrance[1] - 1
  const shift = stop.straightStairs ? stop.entrance[1] - stop.platform[1] + 1 : 0
  const box = (a: number, y: number, l: number, b: number, h: number, r: number, block: number) =>
    brush.fill(stairCell(stop, a + shift, floor + y, l), stairCell(stop, b + shift, floor + h, r), block)
  box(5, -2, -2, 9, 0, 6, kit.wall)
  box(5, 0, -1, 10, 0, 5, kit.floor)
  box(5, 1, -1, 10, 3, 5, Block.Air)
  for (const cross of [-2, 6]) {
    box(5, 1, cross, 9, 2, cross, kit.rail)
    for (const u of [5, 9]) {
      box(u, 1, cross, u, 3, cross, kit.wall)
      box(u, 3, cross, u, 3, cross, kit.lamp)
    }
  }
  box(5, 4, -2, 9, 4, 6, kit.roof)
  if (stop.style === 0) box(5, 5, 0, 9, 5, 4, Block.OxidizedCopper)
  if (stop.style === 1) {
    box(5, 2, -2, 8, 3, -2, Block.Brick)
    box(5, 5, -2, 9, 5, 6, kit.roof)
  }
  if (stop.style === 2) box(6, 2, 6, 8, 2, 6, Block.IronWindow + Number(stop.axis === 0))
  if (stop.style === 3) box(5, 5, 1, 9, 5, 3, Block.MarbleTiles)
  if (stop.enclosedStairs) {
    for (const side of [-2, 6]) {
      box(5, 1, side, 9, 3, side, kit.wall)
      box(6, 2, side, 8, 2, side, Block.IronWindow + Number(stop.axis === 0))
      box(9, 3, side, 9, 3, side, kit.lamp)
    }
    // Cover the unused lane at the head of the stairs, leaving a single enclosed opening.
    const { low, high } = metroStairs(stop).rows[0]
    for (let v = -1; v <= 5; v++) if (v < low || v > high) box(5, 1, v, 5, 3, v, kit.wall)
    box(8, 4, 0, 9, 4, 4, kit.wall)
  }
  for (const v of [0, 4]) {
    const y = stop.wide ? 4 : 3
    box(8, y, v, 8, y, v, stop.wide ? Block.MetroCeilingLight : kit.lamp)
  }
}
