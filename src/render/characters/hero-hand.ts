import { BufferGeometry, Float32BufferAttribute } from 'three'
import { handTemplate } from './hand-surfaces'
import type { HandPose } from './hand-surfaces'

/** Transfer the exported hero hand's UV seams to a posed copy of its original Blender hand mold. */
export function posedHeroHand(body: BufferGeometry, wristX: number, scale: number, mirror: number, pose: HandPose) {
  const rest = handTemplate('relaxed').points
  const posed = handTemplate(pose).points
  const source = body.getAttribute('position')
  const uv = body.getAttribute('uv')
  const moldIndex = new Map<number, number>()
  for (let i = 0; i < source.count; i++) {
    const x = -source.getZ(i) / scale
    const y = (source.getY(i) - .924) / scale
    const z = (source.getX(i) * mirror - wristX) / scale
    if (Math.abs(z) > .15 || y > .05 || y < -.3) continue
    for (let k = 0; k < rest.length; k += 3) {
      if (Math.abs(rest[k] - x) + Math.abs(rest[k + 1] - y) + Math.abs(rest[k + 2] - z) < .00015) {
        moldIndex.set(i, k)
        break
      }
    }
  }
  const positions: number[] = [], coords: number[] = []
  const indices = body.index
  for (let i = 0; i < (indices?.count ?? source.count); i += 3) {
    const tri = [0, 1, 2].map(offset => indices?.getX(i + offset) ?? i + offset)
    if (!tri.every(vertex => moldIndex.has(vertex))) continue
    for (const vertex of tri) {
      const k = moldIndex.get(vertex)!
      positions.push(mirror * posed[k] * scale, posed[k + 1] * scale, posed[k + 2] * scale)
      coords.push(uv.getX(vertex), uv.getY(vertex))
    }
  }
  if (!positions.length) throw new Error('Handform passt nicht zum Figurenexport.')
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(coords, 2))
  geometry.computeVertexNormals()
  return geometry
}
