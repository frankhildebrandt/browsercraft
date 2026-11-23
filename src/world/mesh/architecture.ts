import { architectureDirections, architectureStates } from '../architecture-blocks'
import { architectureShape, fenceLinks, windowFrame } from '../architecture-shapes'
import { fenceWall } from '../collision-shape'
import type { Box } from '../construction'
import type { BlockReader, Vec3 } from '../grid'
import { orientRoof, roofFaces, roofVertices } from '../roof-shape'
import { faceTile } from '../tiles'
import { hidesFace } from './occlusion'
import { FACES, UV } from './surface-buffer'
import type { SurfaceBuffer } from './surface-buffer'

const roofs = architectureDirections.map((_, direction) => roofFaces.map(face => ({
  ...face, normal: orientRoof(face.normal, direction, 0),
  vertices: face.corners.map(index => orientRoof(roofVertices[index], direction)),
  uv: face.normal[0] > 0 ? [UV[0], UV[1], UV[3]] : UV,
})))

function roofMesh(land: SurfaceBuffer, [x, y, z]: Vec3, cell: Vec3, direction: number, finish: number, read: BlockReader) {
  const [rx, rz] = architectureDirections[direction]
  for (const { normal, vertices, shade, uv } of roofs[direction]) {
    const [dx, dy, dz] = normal
    if (dy !== 1) {
      const neighbor = read(x + dx, y + dy, z + dz)
      if (hidesFace(neighbor, normal)) continue
      if (dy === 0 && dx * rx + dz * rz === 0) {
        const state = architectureStates.get(neighbor)
        if (state?.block.form === 'roof' && state.direction === direction) continue
      }
    }
    land.face(cell, vertices, normal, faceTile(finish, dy), shade, uv)
  }
}

function boxFaceCovered(box: Box, parts: readonly Box[], axis: number, positive: boolean) {
  const edge = box[Number(positive)][axis]
  return parts.some(other => other !== box && other[Number(!positive)][axis] === edge &&
    box[0].every((value, i) => i === axis || (value >= other[0][i] && box[1][i] <= other[1][i])))
}

function windowGlass(target: SurfaceBuffer, [x, y, z]: Vec3, direction: number, tint: number) {
  const face = FACES[direction ? 1 : 3]
  const first = target.positions.length / 3
  for (const [corner, [vx, vy, vz]] of face.vertices.entries()) {
    target.positions.push(x + (direction ? .5 : .086 + vx * .828), y + .086 + vy * .828,
      z + (direction ? .086 + vz * .828 : .5))
    target.normals.push(...face.normal)
    target.colors.push(tint >> 16, (tint >> 8) & 255, tint & 255)
    target.uv.push(...UV[corner])
  }
  target.indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
}

export function architectureMesh(land: SurfaceBuffer, glass: SurfaceBuffer, cell: Vec3,
  base: number, id: number, read: BlockReader) {
  const { block, direction } = architectureStates.get(id)!
  const [x, y, z] = cell
  const meshCell: Vec3 = [x, y - base, z]
  if (block.form === 'roof') return roofMesh(land, cell, meshCell, direction, block.finish, read)
  const links = block.form === 'fence' ? fenceLinks(cell, read, fenceWall) : 0
  const boxes = block.form === 'window' ? windowFrame[direction] : architectureShape(id, links, true)!
  for (const box of boxes) {
    land.cuboid(...meshCell, box, normal => {
      const [dx, dy, dz] = normal
      const axis = dx ? 0 : dy ? 1 : 2
      const positive = normal[axis] > 0
      if ((box[Number(positive)][axis] === Number(positive) && hidesFace(read(x + dx, y + dy, z + dz), normal)) ||
          boxFaceCovered(box, boxes, axis, positive)) return
      if (block.form === 'slab' && dy === 0) {
        const state = architectureStates.get(read(x + dx, y, z + dz))
        if (state?.block.form === 'slab' && state.direction === direction) return
      }
      return faceTile(block.finish, dy)
    })
  }
  if (block.form === 'window') windowGlass(glass, meshCell, direction, block.tint!)
}
