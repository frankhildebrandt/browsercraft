import {
  Color, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial,
} from 'three'
import type { BufferGeometry } from 'three'
import type { Vec3 } from '../world/grid'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { woods } from '../world/wood-species'

const stone = [0x9c9c88, 0x6d7476, 0x8f9892, 0x929087, 0x787675, 0xa5a093, 0x7c8884, 0x9a8d7d]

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
    const rocks = stone.map((color, index) => {
      const angle = index * Math.PI / 4
      const rock = new DodecahedronGeometry(1, 0)
        .scale(.133, .100 + index % 3 * .014, .121)
        .rotateY(angle * 1.7)
        .translate(Math.cos(angle) * .333, .12, Math.sin(angle) * .333)
      return paint(rock, color)
    })
    const logs = [0, 1, 2, 3].map(index => {
      const log = new CylinderGeometry(.067, .084, .60 - index * .032, 7, 1)
        .rotateZ(Math.PI * .5)
        .rotateY(index < 2 ? .21 : Math.PI * .52)
        .translate(index < 2 ? 0 : (index % 2 - .5) * .19, index < 2 ? .095 : .211,
          index < 2 ? (index % 2 - .5) * .21 : 0)
      return paint(log, timber ? timber.clone().multiplyScalar(index < 2 ? .68 : .85).getHex() : index < 2 ? 0x644230 : 0x925734)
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

  hide(mesh: InstancedMesh, [x, y, z]: Vec3) {
    if (mesh.material !== this.material) return
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, this.matrix)
      const elements = this.matrix.elements
      if (elements[12] !== x + .5 || elements[13] !== y || elements[14] !== z + .5) continue
      mesh.getMatrixAt(--mesh.count, this.matrix)
      mesh.setMatrixAt(index, this.matrix)
      mesh.instanceMatrix.needsUpdate = true
      return
    }
  }
}
