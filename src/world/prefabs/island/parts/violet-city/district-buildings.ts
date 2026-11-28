import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { cone, gable } from './roof-courses'

type Draw = Pick<PrefabBuilder, 'box' | 'cell'>

export const buildingKinds = ['Haus', 'Halle', 'Turm', 'Kapelle', 'Speicher'] as const
export type BuildingKind = typeof buildingKinds[number]

/** Build on a square lot extending towards positive X/Z, with the entrance on the near edge. */
export function violetBuilding(local: Draw, { size, kind, variant = 0 }: {
  size: number; kind: BuildingKind; variant?: number
}) {
  if (kind === 'Turm') {
    placeTower(local, size)
    return
  }
  if (kind === 'Kapelle') {
    placeChapel(local, size)
    return
  }
  const stories = kind === 'Halle' ? 3 : kind === 'Speicher' ? 3 : size >= 28 || variant === 0 ? 3 : 2
  const wallTop = stories * 6
  const rise = Math.min(16, Math.floor((size - 1) / 2))
  const stone = kind === 'Speicher' ? Block.CutStone : Block.Marble
  shell(local, size, wallTop, stone)
  const mid = Math.floor(size / 2)
  local.box(mid - 1, 1, 0, mid + 1, 5, 0, Block.Air)
  local.box(mid - 2, 6, -1, mid + 2, 6, 0, Block.MageRoofTile)
  windows(local, size, wallTop)
  belts(local, size, wallTop)
  for (const level of [6, 12]) {
    if (level >= wallTop) continue
    local.box(1, level, 1, size - 1, level, size - 1, Block.MarbleTiles)
    local.box(size - 5, level, size - 5, size - 2, level, size - 2, Block.Air)
  }
  local.box(3, 7, -1, size - 3, 7, 0, Block.MarbleTiles)
  local.box(3, 8, -1, size - 3, 8, -1, Block.IronFence)
  gable(local, 0, 0, size, size, wallTop + 1, Block.MageRoofTile, rise)
  dormer(local, mid, wallTop)
  local.box(size - 4, wallTop, size - 4, size - 2, wallTop + rise + 4, size - 2, Block.Marble)
  local.box(size - 4, wallTop + rise + 5, size - 4, size - 2, wallTop + rise + 5, size - 2, Block.DockBrass)
  if (kind !== 'Speicher' || variant !== 2) cornerTurret(local, size - 3, 2, wallTop)
  if (kind === 'Halle') cornerTurret(local, 2, 2, wallTop)
  local.cell(mid, 1, 4, Block.UpholsteredBench)
  local.cell(mid + 2, 1, 4, Block.DiningTable)
  local.cell(mid - 3, 4, 0, Block.QuartzLantern)
  local.cell(mid + 3, 4, 0, Block.QuartzLantern)
}

function placeTower(p: Draw, size: number) {
  const shaft = size >= 30 ? 34 : size >= 22 ? 30 : 26
  const inset = Math.max(2, Math.floor(size / 6))
  shell(p, size, 12, Block.Marble)
  p.box(inset, 1, inset, size - inset, shaft, size - inset, Block.Marble)
  p.box(inset + 1, 2, inset + 1, size - inset - 1, shaft - 1, size - inset - 1, Block.Air)
  const mid = Math.floor(size / 2)
  p.box(mid - 1, 1, 0, mid + 1, 5, inset, Block.Air)
  windows(p, size, 12)
  for (const y of [10, 16, 22]) {
    if (y >= shaft - 2) continue
    p.box(inset, y, inset, size - inset, y, inset, Block.VioletAbbeyWindow)
    p.box(inset, y + 4, inset, size - inset, y + 4, size - inset, Block.DockBrass)
  }
  p.box(3, 8, 0, 5, 10, 0, Block.VioletAbbeyWindow)
  const radius = Math.min(8, Math.floor((size - 2 * inset) / 2))
  cone(p, mid, mid, radius, shaft + 1, Block.MageRoofTile)
  p.cell(mid, shaft + radius + 2, mid, Block.Amethyst)
  p.cell(mid, 1, inset + 2, Block.UpholsteredBench)
}

function placeChapel(p: Draw, size: number) {
  const wallTop = size >= 28 ? 18 : 14
  shell(p, size, wallTop, Block.Marble)
  const mid = Math.floor(size / 2)
  p.box(mid - 1, 1, 0, mid + 1, 6, 0, Block.Air)
  p.box(mid - 2, 8, 0, mid + 2, 12, 0, Block.VioletAbbeyWindow)
  windows(p, size, wallTop)
  belts(p, size, wallTop)
  p.box(2, 3, 0, 3, wallTop - 4, 0, Block.VioletAbbeyWindow)
  p.box(size - 3, 3, 0, size - 2, wallTop - 4, 0, Block.VioletAbbeyWindow)
  gable(p, 0, 0, size, size, wallTop + 1, Block.MageRoofTile, Math.min(10, Math.floor((size - 1) / 2)))
  cone(p, mid, size - 4, 3, wallTop + 1, Block.MageRoofTile)
  p.cell(mid, wallTop + 8, size - 4, Block.Amethyst)
  cornerTurret(p, size - 3, 2, wallTop)
  p.cell(mid, 1, 5, Block.UpholsteredBench)
}

function shell(p: Draw, size: number, wallTop: number, stone: number) {
  p.box(0, 1, 0, size, wallTop, size, stone)
  p.box(1, 1, 1, size - 1, wallTop - 1, size - 1, Block.Air)
  p.box(0, 1, 0, size, 1, 0, Block.CutStone)
  p.box(0, 1, size, size, 1, size, Block.CutStone)
  p.box(0, 1, 0, 0, 1, size, Block.CutStone)
  p.box(size, 1, 0, size, 1, size, Block.CutStone)
}

function windows(p: Draw, size: number, wallTop: number) {
  const mid = Math.floor(size / 2)
  const levels = [[2, 4], [8, 10], ...(wallTop >= 16 ? [[14, 16] as const] : [])]
  for (const [y0, y1] of levels) {
    panes(p, 2, Math.max(2, mid - 3), y0, y1, 0, 'x')
    panes(p, mid + 3, size - 2, y0, y1, 0, 'x')
  }
  for (const edge of [0, size]) panes(p, 5, size - 3, 8, 10, edge, 'z')
  panes(p, 2, size - 2, 8, 10, size, 'x')
}

/** Two-block windows with a marble pier between them. The first pane starts on `from`. */
function panes(p: Draw, from: number, to: number, y0: number, y1: number, fixed: number, axis: 'x' | 'z') {
  for (let i = from; i + 1 <= to; i += 4) {
    if (axis === 'x') p.box(i, y0, fixed, i + 1, y1, fixed, Block.VioletAbbeyWindow)
    else p.box(fixed, y0, i, fixed, y1, i + 1, Block.VioletAbbeyWindow)
  }
}

function belts(p: Draw, size: number, wallTop: number) {
  for (const y of [6, 12]) {
    if (y >= wallTop) continue
    p.box(0, y, 0, size, y, 0, Block.DockBrass)
    p.box(0, y, size, size, y, size, Block.DockBrass)
    p.box(0, y, 0, 0, y, size, Block.DockBrass)
    p.box(size, y, 0, size, y, size, Block.DockBrass)
  }
}

export function dormer(p: Draw, mid: number, wallTop: number) {
  p.box(mid - 1, wallTop + 2, 0, mid + 1, wallTop + 5, 1, Block.Marble)
  p.box(mid, wallTop + 3, 0, mid, wallTop + 4, 0, Block.VioletAbbeyWindow)
  p.box(mid - 1, wallTop + 6, 0, mid + 1, wallTop + 6, 1, Block.MageRoofTile)
}

export function cornerTurret(p: Draw, x: number, z: number, wallTop: number) {
  const top = wallTop + 4
  p.box(x - 2, 1, z - 2, x + 2, top, z + 2, Block.Marble)
  p.box(x - 1, 2, z - 1, x + 1, top - 2, z + 1, Block.Air)
  p.box(x - 2, 8, z - 2, x + 2, 10, z - 2, Block.VioletAbbeyWindow)
  p.box(x - 2, wallTop, z - 2, x + 2, wallTop, z + 2, Block.DockBrass)
  cone(p, x, z, 3, top + 1, Block.MageRoofTile)
  p.cell(x, top + 5, z, Block.DockBrass)
}
