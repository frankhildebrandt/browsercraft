import type { Vec3 } from '../grid'
import { faceTile, Tile } from '../tiles'
import type { MountedModel } from '../../blocks/geometry'
import { woodVariantOf } from '../wood-species'
import { FACES } from './surface-buffer'
import type { SurfaceBuffer } from './surface-buffer'

export function torchMesh(target: SurfaceBuffer, cell: Vec3, id: number, { parts, point, normal }: MountedModel) {
  const wood = woodVariantOf(id)
  for (const { box: [min, max], surface, tilted = false } of parts) {
    const tile = wood && surface === 'Bark' ? faceTile(wood.boards, 0) : Tile[surface]
    for (const face of FACES) {
      if (max[2] === 1 && face.normal[2] === 1) continue
      const vertices = face.vertices.map(([x, y, z]) => point(
        [(x ? max : min)[0], (y ? max : min)[1], (z ? max : min)[2]], tilted))
      const [nx, ny, nz] = face.normal
      target.face(cell, vertices, normal([nx, ny, nz], tilted), tile, face.shade)
    }
  }
}
