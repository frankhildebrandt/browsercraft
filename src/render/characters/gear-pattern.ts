import { dyes } from '../../characters/catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import type { Finish, PixelMesh } from './pixel-mesh'

const patternPixels = [
  (x: number, y: number) => x === 3 || y === 0,
  (_x: number, y: number) => y % 3 === 1,
  (x: number, y: number) => (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0,
  (x: number, y: number) => (Math.abs(x - 3) + Math.abs(y - 3)) % 4 === 2,
  (x: number, y: number) => y % 3 === 0 || (y % 3 === 1 && (x + Math.floor(y / 3)) % 3 === 1),
  (x: number, y: number) => ((x + y) % 5 === 1 || (x - y + 7) % 5 === 2) && y > 0,
  (x: number, y: number) => (Math.abs(x - 3) + y) % 4 === 0,
  (x: number, y: number) => (x * 7 + y * 11 + x * y) % 13 < 3,
]

export function pixelPattern(mesh: PixelMesh, gear: Gear, [x, y, z]: Vec3, w: number, h: number, side: number, finish: Finish = 'matte', borderEnabled = true) {
  const border = dyes[gear.trim][1], stitch = dyes[gear.secondary][1]
  const cellW = w * .116, cellH = h * .115
  const patterned = patternPixels[gear.pattern]
  for (let row = 0; row < 7; row++) for (let col = 0; col < 7; col++) {
    if (patterned(col, row)) mesh.pixel(x + (col - 3) * cellW, y + (row - 2.8) * cellH, z, cellW, cellH, stitch, side, finish)
  }
  if (!borderEnabled) return
  mesh.pixel(x, y - h * .446, z, w * .9, h * .105, border, side, finish)
  mesh.pixel(x + w * .421, y + h * .361, z, w * .105, h * .18, border, side, finish)
}
