import {
  Color, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial,
} from 'three'
import type { BufferGeometry } from 'three'
import type { Vec3 } from '../world/grid'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campfireLogProfile, campfireLogs, campfireRocks } from '../blocks/definitions/basic/campfire'
import { woods } from '../world/wood-species'

function paint(geometry: BufferGeometry, color: number) {
  const mesh = geometry.index ? geometry.toNonIndexed() : geometry
  if (mesh !== geometry) geometry.dispose()
  const tint = new Color(color)
  const position = mesh.getAttribute('position')
  const normal = mesh.getAttribute('normal')
  const colors: number[] = []
  for (let index = 0; index < position.count; index++) {
    const shade = .75 + .25 * Math.max(0, normal.getY(index))
    colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
  }
  mesh.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return mesh
}

export class CampfireModels {
  private readonly geometries = new Map<number, BufferGeometry>()
  private readonly material = new MeshLambertMaterial({ vertexColors: true })
  private readonly matrix = new Matrix4()

  private geometry(species: number) {
    const cached = this.geometries.get(species)
    if (cached) return cached
    const timber = species ? new Color(woods[species].color) : undefined
    const rocks = campfireRocks.map(({ size, orientation, center, color }) => {
      const rock = new DodecahedronGeometry(1, 0).scale(...size).rotateY(orientation).translate(...center)
      return paint(rock, color)
    })
    const { topRadius, bottomRadius, sides } = campfireLogProfile
    const logs = campfireLogs.map(({ length, orientation, center, shade, color }) => {
      const log = new CylinderGeometry(topRadius, bottomRadius, length, sides, 1)
        .rotateZ(Math.PI * .5)
        .rotateY(orientation)
        .translate(...center)
      return paint(log, timber ? timber.clone().multiplyScalar(shade).getHex() : color)
    })
    const parts = [...rocks, ...logs]
    const geometry = mergeGeometries(parts)!
    for (const part of parts) part.dispose()
    this.geometries.set(species, geometry)
    return geometry
  }

  create(positions: Uint8Array) {
    const grouped = new Map<number, Vec3[]>()
    for (let offset = 0; offset < positions.length; offset += 4) {
      const species = positions[offset + 3]
      if (!grouped.has(species)) grouped.set(species, [])
      grouped.get(species)!.push([positions[offset] + .5, positions[offset + 1], positions[offset + 2] + .5])
    }
    return Array.from(grouped, ([species, cells]) => {
      const mesh = new InstancedMesh(this.geometry(species), this.material, cells.length)
      for (const [index, cell] of cells.entries()) mesh.setMatrixAt(index, this.matrix.makeTranslation(...cell))
      mesh.instanceMatrix.needsUpdate = true
      return mesh
    })
  }

  miningGeometry() { return this.geometry(0).clone().translate(.5, 0, .5) }
}
