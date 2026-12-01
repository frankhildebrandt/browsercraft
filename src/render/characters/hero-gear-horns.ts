import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import type { BufferGeometry, SkinnedMesh } from 'three'
import type { HelmetOpening } from './hero-gear-openings'

interface SurfacePoint { face: readonly [number, number, number]; weights: Vector3 }
const rings = new WeakMap<BufferGeometry, SurfacePoint[]>()
const bothFaces = new MeshBasicMaterial({ side: DoubleSide })

/** Locate the horn wall around its root on the authored, unposed surface. */
function hornRing(geometry: BufferGeometry) {
  const cached = rings.get(geometry)
  if (cached) return cached
  const horn = new Mesh(geometry, bothFaces), ring: SurfacePoint[] = []
  const center = new Vector3(.162, 1.665, .093)
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    const direction = new Vector3(0, Math.cos(angle), Math.sin(angle))
    const hit = new Raycaster(center, direction, 0, .09).intersectObject(horn)[0]
    if (hit?.face && hit.barycoord) ring.push({ face: [hit.face.a, hit.face.b, hit.face.c], weights: hit.barycoord })
  }
  rings.set(geometry, ring)
  return ring
}

/** Carry the same horn-root triangle samples into the selected shape, including shortened or raised horns. */
export function aurochsHornOpening(body: SkinnedMesh, headHeight: number): HelmetOpening | undefined {
  const box = new Box3(), vertex = new Vector3(), point = new Vector3()
  const ring = hornRing(body.geometry)
  if (ring.length !== 8) return
  for (const { face, weights } of ring) {
    point.set(0, 0, 0)
    for (const [k, index] of face.entries()) {
      Mesh.prototype.getVertexPosition.call(body, index, vertex)
      point.addScaledVector(vertex, weights.getComponent(k))
    }
    box.expandByPoint(point)
  }
  const center = box.getCenter(new Vector3()), span = box.getSize(new Vector3())
  // Allow for float32 roundoff when a morph collapses a cross-section at metre scale.
  if (!(span.y > .00001 && span.z > .00001)) return
  // An octagon with this apothem keeps even its corners inside the measured horn surface.
  return { y: center.y - headHeight, z: center.z, height: span.y * .46, depth: span.z * .46, fromX: .079 }
}
