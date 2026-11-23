import type { BufferGeometry } from 'three'
import type { Vec3 } from '../world/grid'

/** Remove stale triangles until the worker publishes a fresh chunk mesh. */
export function hideVoxelFaces(geometry: BufferGeometry, cell: Vec3) {
  const { index, attributes: { position, normal }, drawRange } = geometry
  if (!index || !position || !normal) return
  const indices = index.array
  const end = Math.min(index.count, drawRange.count)
  let kept = 0
  for (let offset = 0; offset < end; offset += 3) {
    const a = indices[offset], b = indices[offset + 1], c = indices[offset + 2]
    const removed = cell.every((value, axis) => {
      const center = (position.getComponent(a, axis) + position.getComponent(b, axis) + position.getComponent(c, axis)) / 3
      return value === Math.floor(center - normal.getComponent(a, axis) * .001)
    })
    if (removed) continue
    if (kept !== offset) indices.copyWithin(kept, offset, offset + 3)
    kept += 3
  }
  if (kept !== end) {
    geometry.setDrawRange(0, kept)
    index.needsUpdate = true
  }
}
