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

/** Fit the globe and two lid poses to the face facets. */
export function sculptEyes(head: HeadShape, sockets: readonly EyeSocket[], colors: readonly PixelColor[],
  relief: number, round: boolean) {
  const prefix = head.beast ? head.beast.lynx ? 'lynx' : 'fennec'
    : round ? 'round' : head.anatomy === 'human' ? 'wayfarer' : head.anatomy === 'bone' ? 'grave' : undefined
  const globe = prefix ? eyeMeshes[`${prefix}Globe`] : eyeMeshes.globe
  const lidsOpen = prefix ? eyeMeshes[`${prefix}LidsOpen`] : eyeMeshes.lidsOpen
  const lidsHalf = prefix ? eyeMeshes[`${prefix}LidsHalf`] : eyeMeshes.lidsHalf
  const lidsClosed = prefix ? eyeMeshes[`${prefix}LidsClosed`] : eyeMeshes.lidsClosed
  const fit = (mesh: PixelMesh, template: MeshTemplate) => {
    for (const { side, x, y, width, height, tilt } of sockets) {
      const orbital = head.anatomy === 'human' || head.beast?.lynx
      const center = orbital ? head.surface.frontAt(x, y) : 0
      const radius = width * .26
      const slope = orbital ? (head.surface.frontAt(x + radius, y) - head.surface.frontAt(x - radius, y)) / (2 * radius) : 0
      const eyeDepth = orbital ? Math.min(width, head.width * (head.beast ? .178 : .153)) : width
      const points = []
      for (let i = 0; i < template.points.length; i += 3) {
        const u = template.points[i], v = template.points[i + 1], bulge = template.points[i + 2]
        const px = x + side * width * u
        const py = y + height * (v + tilt * u)
        const skin = head.surface.frontAt(px, py)
        // Seat the globe on the tangent across the orbit. The lid margins return
        // to the skin at the canthi and at the top and bottom of the socket.
        const weight = orbital ? Math.max(0, 1 - (u / .55) ** 2 - (v / .61) ** 2) : 0
        const offset = Math.max(-.0035, Math.min(.0008, center + slope * (px - x) - skin))
        const depth = skin + weight * offset + relief + eyeDepth * bulge
        points.push(px * side, py, depth)
      }
      mesh.sculpt({ points, triangles: template.triangles }, [0, 0, 0], [side, 1, 1], colors, 'matte', true)
    }
  }
  const base = new PixelMesh()
  fit(base, globe)
  fit(base, lidsOpen)
  const eye = base.mesh()
  eye.name = 'Augenlider'
  const opticalFloats = globe.triangles.length / 4 * 9 * sockets.length
  const morphed = [lidsHalf, lidsClosed].map(template => {
    const lids = new PixelMesh()
    fit(lids, template)
    return lids.mesh().geometry.attributes
  })
  for (const name of ['position', 'normal'] as const) {
    eye.geometry.morphAttributes[name] = morphed.map((attributes, index) => {
      const points = Float32Array.from(eye.geometry.attributes[name].array)
      // Recess the optical layer under the skin at full closure.
      if (name === 'position' && index === 1) {
        for (let i = 2; i < opticalFloats; i += 3) points[i] -= .018
      }
      points.set(attributes[name].array, opticalFloats)
      return new Float32BufferAttribute(points, 3)
    })
  }
  eye.updateMorphTargets()
  return eye
}
