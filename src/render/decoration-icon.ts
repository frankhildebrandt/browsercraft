import type { Box } from '../blocks/geometry'
import { faceTile } from '../world/tiles'

type Transform = [number, number, number, number, number, number]
type DrawFace = (tile: number, transform: Transform, shade: number) => void

/** Project each decorative part in the same view as the full-block icons. */
export function decorationIcon(id: number, parts: readonly Box[], draw: DrawFace) {
  const depth = ([[x, y, z], [a, b, c]]: Box) => x + a - z - c + (y + b) * .55
  const ordered = [...parts].sort((a, b) => depth(a) - depth(b))
  const side = faceTile(id, 0), top = faceTile(id, 1)
  for (const [[x, bottom, z], [right, high, back]] of ordered) {
    const dx = right - x, dz = back - z
    const height = (high - bottom) * 20
    const px = 7 + (x + z) * 17, py = 14 + (1 - high) * 20 + (x - z) * 9
    draw(side, [17 * dx, 9 * dx, 0, height, px, py], .23)
    draw(side, [17 * dz, -9 * dz, 0, height, px + 17 * dx, py + 9 * dx], .06)
    draw(top, [17 * dz, -9 * dz, 17 * dx, 9 * dx, px, py], 0)
  }
}
