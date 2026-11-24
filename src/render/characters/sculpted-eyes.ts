import { Float32BufferAttribute } from 'three'
import { eyeMeshes } from './eye-mesh-data'
import type { HeadShape } from './folk-shapes'
import { PixelMesh } from './pixel-mesh'
import type { MeshTemplate, PixelColor } from './pixel-mesh'

export interface EyeSocket {
  side: number
  x: number
  y: number
  width: number
  height: number
  tilt: number
}

/** Fit the eye to the face facets and preserve the optical surfaces during a blink. */
export function sculptEyes(head: HeadShape, sockets: readonly EyeSocket[], colors: readonly PixelColor[], relief: number) {
  const fit = (mesh: PixelMesh, template: MeshTemplate) => {
    for (const { side, x, y, width, height, tilt } of sockets) {
      const points = []
      for (let i = 0; i < template.points.length; i += 3) {
        const u = template.points[i], v = template.points[i + 1], bulge = template.points[i + 2]
        const px = x + side * width * u
        const py = y + height * (v + tilt * u)
        const depth = head.surface.frontAt(px, py) + relief + width * bulge
        points.push(px * side, py, depth)
      }
      mesh.sculpt({ points, triangles: template.triangles }, [0, 0, 0], [side, 1, 1], colors, 'matte', true)
    }
  }
  const base = new PixelMesh()
  fit(base, eyeMeshes.globe)
  fit(base, eyeMeshes.lidsOpen)
  const eye = base.mesh()
  eye.name = 'Augenlider'
  const opticalFloats = eyeMeshes.globe.triangles.length / 4 * 9 * sockets.length
  const morphed = [eyeMeshes.lidsHalf, eyeMeshes.lidsClosed].map(template => {
    const lids = new PixelMesh()
    fit(lids, template)
    return lids.mesh().geometry.attributes
  })
  for (const name of ['position', 'normal'] as const) {
    eye.geometry.morphAttributes[name] = morphed.map(attributes => {
      const points = Float32Array.from(eye.geometry.attributes[name].array)
      points.set(attributes[name].array, opticalFloats)
      return new Float32BufferAttribute(points, 3)
    })
  }
  eye.updateMorphTargets()
  return eye
}
