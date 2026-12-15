import { grassPatch } from 'slop3.js/terrain/grass'
import { hashAt, noise } from './noise'
import { blocks } from '../blocks/catalog'

export { grassStride as GRASS_STRIDE } from 'slop3.js/terrain/grass'

const grassStyles = { meadow: 0, dry: 1, tropical: 2, alpine: 3 } as const
export const grassType = blocks.map(block => block.grass && grassStyles[block.grass])

export function growGrass(vertices: number[], x: number, y: number, z: number, wx: number, wz: number, type = 0) {
  const patch = noise(wx / 5, wz / 5, 5641)
  const count = type === 1 ? patch > .54 ? 4 : 0 : patch > .36 ? 8 : 3
  const scale = type === 2 ? 1.45 : type === 3 ? .7 : 1
  grassPatch(vertices, { x, y: y + 1.004, z, count, vigor: patch, scale, style: type },
    (offset, lane) => hashAt(wx, y + offset, wz, lane))
}
