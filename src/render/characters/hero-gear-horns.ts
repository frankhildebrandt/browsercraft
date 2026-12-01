import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import type { SkinnedMesh } from 'three'
import type { HelmetOpening } from './hero-gear-openings'

const bothFaces = new MeshBasicMaterial({ side: DoubleSide })

/** Measure the selected horn across its actual morphed triangles just outside the cheek. */
export function aurochsHornOpening(body: SkinnedMesh, headHeight: number): HelmetOpening {
  const surface = new Mesh(body.geometry, bothFaces)
  surface.morphTargetInfluences = body.morphTargetInfluences
  const x = .194, depth = .093
  const section = (start: Vector3, direction: Vector3) => new Raycaster(start, direction, 0, .30)
    .intersectObject(surface).filter((hit, i, hits) => i === 0 || hit.distance - hits[i - 1].distance > .0001)
  const vertical = section(new Vector3(x, 1.80, depth), new Vector3(0, -1, 0))
  const top = vertical[0]?.point.y ?? 1.707, bottom = vertical[1]?.point.y ?? 1.622
  const middle = (top + bottom) / 2
  const sagittal = section(new Vector3(x, middle, .24), new Vector3(0, 0, -1))
  const front = sagittal[0]?.point.z ?? .135, back = sagittal[1]?.point.z ?? .048
  return { y: middle - headHeight, z: (front + back) / 2, height: (top - bottom) * .46,
    depth: (front - back) * .46, fromX: .079 }
}
