import { Box3, BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector3 } from 'three'
import type { Material } from 'three'
import type { TerrainOverview } from '../world/terrain-overview'

/** Share vertex buffers across independent frustum-cullable index ranges. */
export function distantLand(data: TerrainOverview, material: Material) {
  const ground = new Group()
  const position = new BufferAttribute(data.positions, 3)
  const normal = new BufferAttribute(data.normals, 3)
  const snow = new BufferAttribute(data.snowRetention, 1, true)
  const color = new BufferAttribute(data.colors, 3, true)
  for (const { start, end, minX, maxX, minY, maxY, minZ, maxZ } of data.regions) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', position)
    geometry.setAttribute('normal', normal)
    geometry.setAttribute('snowRetention', snow)
    geometry.setAttribute('color', color)
    geometry.setIndex(new BufferAttribute(data.indices.subarray(start, end), 1))
    // The detail transition shader can lower overview vertices by up to 3 blocks.
    const bounds = new Box3(new Vector3(minX, minY - 3, minZ), new Vector3(maxX, maxY, maxZ))
    geometry.boundingBox = bounds
    geometry.boundingSphere = bounds.getBoundingSphere(new Sphere())
    ground.add(new Mesh(geometry, material))
  }
  return ground
}
