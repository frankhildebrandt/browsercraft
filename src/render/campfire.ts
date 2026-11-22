import {
  Color, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial,
} from 'three'
import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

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
  private readonly geometry: BufferGeometry
  private readonly material = new MeshLambertMaterial({ vertexColors: true })

  constructor() {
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
      return paint(log, index < 2 ? 0x644230 : 0x925734)
    })
    const parts = [...rocks, ...logs]
    this.geometry = mergeGeometries(parts)!
    for (const part of parts) part.dispose()
  }

  create(positions: Uint8Array) {
    const mesh = new InstancedMesh(this.geometry, this.material, positions.length / 3)
    const matrix = new Matrix4()
    for (let offset = 0; offset < positions.length; offset += 3) {
      mesh.setMatrixAt(offset / 3, matrix.makeTranslation(positions[offset] + .5, positions[offset + 1], positions[offset + 2] + .5))
    }
    mesh.instanceMatrix.needsUpdate = true
    return mesh
  }
}
