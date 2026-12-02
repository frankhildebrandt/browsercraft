import { waterHeight } from '../water-level'
import { architectureDirections, architectureStates, fenceLinks } from '../architecture-blocks'
import type { GlassGeometry, SlopeGeometry } from '../../blocks/families/architectural-block'
import { fenceWall } from '../collision-shape'
import type { Box } from '../../blocks/geometry'
import type { BlockReader, Vec3 } from '../grid'
import { faceTile } from '../tiles'
import { hidesFace } from './occlusion'
import { UV } from './surface-buffer'
import type { SurfaceBuffer } from './surface-buffer'

const reverseTriangleUv = [UV[0], UV[1], UV[3]]

function roofMesh(land: SurfaceBuffer, [x, y, z]: Vec3, cell: Vec3, direction: number, finish: number,
  read: BlockReader, slope: SlopeGeometry) {
  const [rx, rz] = architectureDirections[direction]
  for (const { normal, vertices, shade, alternateUv, uv } of slope.faces[direction]) {
    const [dx, dy, dz] = normal
    if (dy !== 1) {
      const neighbor = read(x + dx, y + dy, z + dz)
      if (hidesFace(neighbor, normal)) continue
      if (slope.parallelSides && dy === 0 && dx * rx + dz * rz === 0) {
        const state = architectureStates.get(neighbor)
        if (state?.block.design.slope === slope && state.direction === direction) continue
      }
    }
    land.face(cell, vertices, normal, faceTile(finish, dy), shade, uv ?? (alternateUv ? reverseTriangleUv : UV))
  }
}

function boxFaceCovered(box: Box, parts: readonly Box[], axis: number, positive: boolean) {
  const edge = box[Number(positive)][axis]
  return parts.some(other => other !== box && other[Number(!positive)][axis] === edge &&
    box[0].every((value, i) => i === axis || (value >= other[0][i] && box[1][i] <= other[1][i])))
}

function windowGlass(target: SurfaceBuffer, cell: Vec3, direction: number, tint: number, glass: GlassGeometry, wet: boolean) {
  const face = glass.panes[direction]
  const first = target.positions.length / 3
  const rgb = [tint >> 16, (tint >> 8) & 255, tint & 255]
  if (wet) {
    rgb[0] *= .34
    rgb[1] *= .71
    rgb[2] *= .75
  }
  for (const [corner, vertex] of face.vertices.entries()) {
    target.positions.push(...glass.point(cell, vertex, direction))
    target.normals.push(...face.normal)
    target.colors.push(...rgb)
    target.uv.push(...UV[corner])
  }
  target.indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
}

export function architectureMesh(land: SurfaceBuffer, glass: SurfaceBuffer, cell: Vec3,
  base: number, id: number, read: BlockReader) {
  const state = architectureStates.get(id)!
  const { block, direction } = state
  const [x, y, z] = cell
  const meshCell: Vec3 = [x, y - base, z]
  const { slope, glass: glazing, faces } = block.design
  if (slope) return roofMesh(land, cell, meshCell, direction, block.finish, read, slope)
  if (faces) {
    for (const { vertices, normal, shade } of faces(state)) land.face(meshCell, vertices, normal, faceTile(block.finish, normal[1]), shade)
    return
  }
  const links = block.form === 'fence' ? fenceLinks(cell, read, fenceWall) : 0
  const boxes = glazing?.frame[direction] ?? block.shape(state, links, true)!
  for (const box of boxes) {
    land.cuboid(...meshCell, box, normal => {
      const [dx, dy, dz] = normal
      const axis = dx ? 0 : dy ? 1 : 2
      const positive = normal[axis] > 0
      if ((box[Number(positive)][axis] === Number(positive) && hidesFace(read(x + dx, y + dy, z + dz), normal)) ||
          boxFaceCovered(box, boxes, axis, positive)) return
      if ((block.form === 'slab' || block.form === 'quarter') && dy === 0) {
        const state = architectureStates.get(read(x + dx, y, z + dz))
        if (state?.block.form === block.form && state.direction === direction) return
      }
      return faceTile(block.finish, dy)
    })
  }
  if (glazing) {
    const [dx, dy, dz] = glazing.panes[direction].normal
    const wet = waterHeight(read(x + dx, y + dy, z + dz)) === 1 || waterHeight(read(x - dx, y - dy, z - dz)) === 1
    windowGlass(glass, meshCell, direction, block.tint!, glazing, wet)
  }
}
