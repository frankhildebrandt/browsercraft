import { DataUtils, SphericalHarmonics3, Vector3 } from 'three'

/** Unit-cube coordinate of pixel (column, row) on a face, in three.js cube face order (+x, −x, +y, −y, +z, −z). */
function cubeCoordinate(face: number, column: number, row: number, target: Vector3) {
  switch (face) {
    case 0: return target.set(1, row, -column)
    case 1: return target.set(-1, row, column)
    case 2: return target.set(column, 1, -row)
    case 3: return target.set(column, -1, row)
    case 4: return target.set(column, row, 1)
    default: return target.set(-column, row, -1)
  }
}

/**
 * Project six square half-float RGBA cube faces, as read from a WebGL cube render target, onto order-2 spherical
 * harmonics. Each texel counts with its solid angle, so the result integrates radiance over the sphere.
 */
export function projectCubeFaces(faces: readonly Uint16Array[], size: number, target = new SphericalHarmonics3()) {
  const { coefficients } = target.zero()
  const basis = new Array<number>(9).fill(0)
  const point = new Vector3()
  const texel = 2 / size
  let totalWeight = 0
  faces.forEach((pixels, face) => {
    for (let index = 0; index < size * size; index++) {
      const column = -(1 - (index % size + .5) * texel)
      const row = 1 - (Math.floor(index / size) + .5) * texel
      cubeCoordinate(face, column, row, point)
      const lengthSq = point.lengthSq()
      const weight = 4 / (Math.sqrt(lengthSq) * lengthSq)
      totalWeight += weight
      SphericalHarmonics3.getBasisAt(point.normalize(), basis)
      const red = DataUtils.fromHalfFloat(pixels[index * 4]) * weight
      const green = DataUtils.fromHalfFloat(pixels[index * 4 + 1]) * weight
      const blue = DataUtils.fromHalfFloat(pixels[index * 4 + 2]) * weight
      for (let j = 0; j < 9; j++) {
        coefficients[j].x += basis[j] * red
        coefficients[j].y += basis[j] * green
        coefficients[j].z += basis[j] * blue
      }
    }
  })
  const norm = 4 * Math.PI / totalWeight
  for (const coefficient of coefficients) coefficient.multiplyScalar(norm)
  return target
}
