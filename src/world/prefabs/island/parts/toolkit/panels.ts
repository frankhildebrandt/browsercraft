import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { floors, walls } from './surfaces'

type Panel = {
  halfSpan: number
  height: number
  finish: keyof typeof walls
  pattern?: 'plain' | 'framed' | 'braced' | 'banded' | 'lattice' | 'pilasters'
  condition?: 'kept' | 'weathered' | 'patched'
}

/** Build exterior facades or interior partitions on local X, centered at their foot. */
export function wallPanel(p: PrefabBuilder, { halfSpan, height, finish, pattern, condition }: Panel) {
  const [stone, plinth, cornice, repair] = walls[finish]
  masonryWall(p, { halfSpan, height, stone, plinth, cornice })
  for (let x = -halfSpan; x <= halfSpan; x++) {
    const bay = (x + halfSpan) % 4
    for (let y = 1; y < height - 1; y++) {
      const frame = (pattern === 'framed' || pattern === 'braced') && (bay === 0 || x === halfSpan)
      const lattice = pattern === 'lattice' && (bay === y % 4 || bay === (4 - y % 4) % 4)
      const pilaster = pattern === 'pilasters' && (bay === 0 || x === halfSpan)
      if (pilaster) {
        p.box(x, y, 0, x, y, 1, cornice)
      } else if (lattice || frame || (pattern === 'braced' && bay === y % 4) || (pattern === 'banded' && y % 2 === 0)) {
        p.cell(x, y, 0, cornice)
      } else if (condition === 'patched' && y <= 2 && bay === 1) {
        p.cell(x, y, 0, repair)
      } else if (condition === 'weathered' && Math.abs(x * 7 + y * 3) % (5 + y) === 1) {
        p.cell(x, y, 0, repair)
      }
    }
  }
}

type FloorPattern = 'border' | 'checks' | 'stripes' | 'diamonds' | 'rings' | 'chevrons' | 'cross'

function floorAccent(pattern: FloorPattern, x: number, z: number, width: number, length: number) {
  const dx = Math.abs(x - Math.floor(width / 2)), dz = Math.abs(z - Math.floor(length / 2))
  switch (pattern) {
    case 'checks': return (x + z) % 2 === 1
    case 'stripes': return z % 3 === 0
    case 'diamonds': return (dx + dz) % 4 === 0
    case 'rings': return Math.min(x, z, width - 1 - x, length - 1 - z) % 3 === 0
    case 'chevrons': return (dx + z) % 3 === 0
    case 'cross': return dx === 0 || dz === 0
    case 'border': return x === 0 || z === 0 || x === width - 1 || z === length - 1
  }
}

/** Lay a rectangular floor from its minimum X/Z corner at walking-surface block height. */
export function floorPanel(p: PrefabBuilder, { width, length, finish, pattern = 'border' }: {
  width: number; length: number; finish: keyof typeof floors; pattern?: FloorPattern
}) {
  const [field, edge] = floors[finish]
  p.box(0, 0, 0, width - 1, 0, length - 1, field)
  for (let x = 0; x < width; x++) for (let z = 0; z < length; z++) {
    if (floorAccent(pattern, x, z, width, length)) p.cell(x, 0, z, edge)
  }
}
