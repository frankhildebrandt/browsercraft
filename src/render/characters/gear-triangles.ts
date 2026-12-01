import { BufferGeometry, Float32BufferAttribute } from 'three'

/** A wardrobe vertex stores XYZ, followed by its normal, colour, UV and other surface attributes. */
export type GearFace = number[][]

/** Apply a cut or subdivision to each triangle and carry its material and interpolated attributes across. */
export function reshapeGear(source: BufferGeometry, cut: (triangle: GearFace) => GearFace[]) {
  const result = new BufferGeometry()
  const { position, ...other } = source.attributes
  const fields = Object.entries({ position, ...other }).map(([name, attribute]) => ({ name, attribute, data: [] as number[] }))
  const groups = source.groups.length ? source.groups : [{ start: 0, count: source.index?.count ?? position.count, materialIndex: 0 }]
  const read = (offset: number) => {
    const index = source.index?.getX(offset) ?? offset
    return fields.flatMap(({ attribute }) => Array.from({ length: attribute.itemSize }, (_, k) => attribute.getComponent(index, k)))
  }
  const write = (vertex: number[]) => {
    let offset = 0
    for (const { attribute, data } of fields) {
      for (let k = 0; k < attribute.itemSize; k++) data.push(vertex[offset++])
    }
  }
  for (const group of groups) {
    const start = fields[0].data.length / 3
    for (let i = group.start; i < group.start + group.count; i += 3) {
      for (const face of cut([read(i), read(i + 1), read(i + 2)])) {
        for (let k = 1; k < face.length - 1; k++) {
          write(face[0])
          write(face[k])
          write(face[k + 1])
        }
      }
    }
    if (source.groups.length) result.addGroup(start, fields[0].data.length / 3 - start, group.materialIndex)
  }
  for (const { name, attribute, data } of fields) result.setAttribute(name, new Float32BufferAttribute(data, attribute.itemSize))
  source.dispose()
  return result
}
