import { Block } from '../block-ids'
import { architectureDirections } from '../../blocks/geometry'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { MetroStop } from './network'
import { SURFACE_PLATFORM_END, surfaceStationCell, VIADUCT_PIER_ROWS, VIADUCT_PIER_SIDES, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'

const center = WIDE_METRO_TRACKS / 2
const open = (block: number) => block === Block.Air || block === Block.Water

export function surfaceAccessEnd(stop: MetroStop) {
  return Math.floor(stop.entrance[stop.axis * 2]) - Math.floor(stop.rail[stop.axis * 2])
}

export function surfaceStationRoom(brush: VoxelBrush, stop: MetroStop, wall: number, shell: boolean) {
  const at = (u: number, h: number, v: number) => surfaceStationCell(stop, u, stop.rail[1] + h, v)
  if (shell) {
    if (stop.viaduct) {
      brush.fill(at(-WIDE_METRO_PLATFORM_END, -1, 2), at(WIDE_METRO_PLATFORM_END, -1, WIDE_METRO_TRACKS - 2), wall)
      for (const u of VIADUCT_PIER_ROWS) {
        brush.fill(at(u, -2, 2), at(u + 1, -2, WIDE_METRO_TRACKS - 2), wall)
        for (const v of VIADUCT_PIER_SIDES) brush.fill(at(u, -29, v), at(u + 1, -3, v + 1), wall, open)
      }
      return
    }
    brush.fill(at(-WIDE_METRO_PLATFORM_END, -10, 2), at(WIDE_METRO_PLATFORM_END, -1, WIDE_METRO_TRACKS - 2), wall, open)
  } else {
    brush.fill(at(-SURFACE_PLATFORM_END, 0, -4), at(SURFACE_PLATFORM_END, 8, WIDE_METRO_TRACKS + 4), Block.Air)
  }
}

/** A fenced island platform with a direct approach and a small sheltered waiting area. */
export function stampSurfaceStation(brush: VoxelBrush, stop: MetroStop, wall: number, paving: number, lamp: number) {
  const at = (u: number, h: number, v: number) => surfaceStationCell(stop, u, stop.rail[1] + h, v)
  const box = (u: number, h: number, v: number, end: number, top: number, side: number, block: number) =>
    brush.fill(at(u, h, v), at(end, top, side), block)
  const length = WIDE_METRO_PLATFORM_END
  const end = surfaceAccessEnd(stop)
  const direction = Math.sign(end)
  const deck = (length + 1) * direction
  const fence = stop.style === 1 ? Block.CopperFence : Block.IronFence
  const street = stop.entrance[1] - stop.platform[1]
  const lintel = street + (stop.viaduct ? 4 : 3)
  if (stop.viaduct) {
    const ascent = architectureDirections.findIndex(([dx, dz]) => (stop.axis === 0 ? dx : dz) === -direction)
    for (let u = Math.abs(deck); u < Math.abs(end); u++) {
      const along = u * direction, h = Math.abs(deck) - u
      box(along, h - 1, center - 2, along, h - 1, center + 2, wall)
      box(along, h, center - 2, along, h + 4, center + 2, Block.Air)
      box(along, h, center - 1, along, h, center + 1, Block.StoneStairs + ascent)
      for (const edge of [-2, 2]) box(along, h, center + edge, along, h + 1, center + edge, fence)
    }
    box(end, street - 2, center - 2, end, street, center + 2, paving)
    box(end, street + 1, center - 2, end, street + 4, center + 2, Block.Air)
  } else {
    brush.fill(at(deck, -10, center - 2), at(end, -1, center + 2), wall, open)
    box(deck, 0, center - 2, end, 0, center + 2, paving)
    box(deck, 1, center - 2, end, 4, center + 2, Block.Air)
  }
  box(-length * direction, 1, 2, -length * direction, 1, WIDE_METRO_TRACKS - 2, fence)
  for (const side of [-1, 1]) {
    box(length * direction, 1, center + side * 3, length * direction, 1, center + side * 6, fence)
    if (!stop.viaduct) box(deck, 1, center + side * 2, end, 1, center + side * 2, fence)
    box(end, street + 1, center + side * 2, end, lintel, center + side * 2, wall)
    brush.write(...at(end, lintel + 1, center + side * 2), lamp)
    for (const u of [-12, -4]) box(u, 1, center + side * 3, u, 5, center + side * 3, wall)
  }
  box(end, lintel, center - 1, end, lintel, center + 1, wall)
  const roof = [Block.CopperPanel, Block.Brick, Block.LarchBoards, Block.QuartzPillar][stop.style]
  box(-12, 5, center - 3, -4, 5, center + 3, roof)
  box(-11, 5, center, -11, 5, center, Block.MetroCeilingLight)
  box(-5, 5, center, -5, 5, center, Block.MetroCeilingLight)
}
