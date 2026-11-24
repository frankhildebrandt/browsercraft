import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4 } from 'three'
import type { MeshLambertMaterial } from 'three'
import { Block } from '../world/block-ids'
import { TREE_INSTANCE_STRIDE, TREE_LOD_ROOT_DEPTH } from '../world/forest-overview'
import type { ForestBatch } from '../world/forest-overview'
import type { Vec3 } from '../world/grid'
import { faceTile } from '../world/tiles'
import type { TreeKind } from '../world/tree-crowns'

type Band = readonly [height: number, radius: number]
const PALM_HUB = .94
const crowns: Record<TreeKind, readonly Band[]> = {
  oak: [[.43, 1.7], [.62, 3.28], [.83, 3.05], [1, 1.12]],
  spruce: [[.41, 3.08], [.54, 3.02], [.54, 2.02], [.73, 1.94], [.73, .9], [1, .47]],
  poplar: [[.36, .76], [.44, 1.94], [.65, 1.86], [.65, 1.16], [.90, 1.0], [1, .44]],
  willow: [[.44, 3.33], [.73, 3.42], [1, 1.95]],
  palm: [[.82, .68], [PALM_HUB, 1.15], [1, .65]],
  jungle: [[.59, 1.82], [.78, 3.42], [.91, 3.1], [1, 1.69]],
  'pine-scrub': [[.51, 1.62], [.7, 3.15], [.89, 2.53], [1, .93]],
}

function treeGeometry({ kind, log, leaves, snow }: ForestBatch, palette: Uint8Array, sides: 4 | 8) {
  const positions: number[] = [], colors: number[] = []
  const bark = faceTile(log, 0) * 3
  const leaf = faceTile(leaves, 1) * 3
  const frost = faceTile(Block.Snow, 1) * 3
  const at = (coords: Vec3, foliage: boolean) => {
    positions.push(...coords)
    const height = coords[1]
    const cover = foliage && snow ? Math.min(.94, Math.max(0, (height - .86) * 6.8)) : 0
    const shade = foliage ? .78 + .22 * height : .81
    const tile = foliage ? leaf : bark
    for (let channel = 0; channel < 3; channel++) {
      colors.push(shade * (palette[tile + channel] * (1 - cover) + palette[frost + channel] * cover) / 255)
    }
  }
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, foliage: boolean) => {
    for (const corner of [a, b, c, a, c, d]) at(corner, foliage)
  }
  const ring = ([y, r]: Band): Vec3[] => sides === 4 ? [[-r, y, -r], [-r, y, r], [r, y, r], [r, y, -r]] :
    [[-r * .46, y, -r], [-r, y, -r * .46], [-r, y, r * .46], [-r * .46, y, r],
      [r * .46, y, r], [r, y, r * .46], [r, y, -r * .46], [r * .46, y, -r]]
  const cap = (points: Vec3[], top: boolean) => {
    for (let i = 1; i + 1 < points.length; i++) {
      for (const point of [points[0], points[top ? i : i + 1], points[top ? i + 1 : i]]) at(point, true)
    }
  }
  const volume = (bands: readonly Band[], foliage: boolean) => {
    const base = ring(bands[0])
    if (foliage) cap(base, false)
    let low = base
    for (const band of bands.slice(1)) {
      const high = ring(band)
      for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides
        quad(low[i], low[next], high[next], high[i], foliage)
      }
      low = high
    }
    if (foliage) cap(low, true)
  }
  volume([[0, .46], [crowns[kind][0][0] + .12, .38]], false)
  volume(crowns[kind], true)
  if (kind === 'palm') {
    for (const [x, z] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
      quad([x * .45, PALM_HUB, z * .45], [x * 1.8 - z * .66, .98, z * 1.8 + x * .66],
        [x * 3.6, .76, z * 3.6], [x * 1.8 + z * .66, .98, z * 1.8 - x * .66], true)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

/** Reuse one crown and trunk geometry per species across cullable instance groups. */
export class DistantForest {
  private readonly models = new Map<string, BufferGeometry>()

  constructor(private readonly palette: Uint8Array, private readonly material: MeshLambertMaterial, private readonly sides: 4 | 8) {}

  create(batch: ForestBatch) {
    const key = `${batch.kind}/${batch.leaves}/${batch.log}/${batch.snow}`
    let model = this.models.get(key)
    if (!model) {
      model = treeGeometry(batch, this.palette, this.sides)
      this.models.set(key, model)
    }
    return treeInstances(batch, model, this.material)
  }
}

function treeInstances(batch: ForestBatch, model: BufferGeometry, material: MeshLambertMaterial) {
  const mesh = new InstancedMesh(model, material, batch.instances.length / TREE_INSTANCE_STRIDE)
  const matrix = new Matrix4(), tint = new Color()
  for (let i = 0; i < mesh.count; i++) {
    const row = i * TREE_INSTANCE_STRIDE
    const x = batch.instances[row], y = batch.instances[row + 1], z = batch.instances[row + 2]
    const height = batch.instances[row + 3], width = batch.instances[row + 4], brightness = batch.instances[row + 5]
    const leanX = batch.instances[row + 6], leanZ = batch.instances[row + 7]
    const root = TREE_LOD_ROOT_DEPTH / height
    const shearX = leanX / (PALM_HUB - root), shearZ = leanZ / (PALM_HUB - root)
    mesh.setMatrixAt(i, matrix.set(width, shearX, 0, x - root * shearX, 0, height, 0, y,
      0, shearZ, width, z - root * shearZ, 0, 0, 0, 1))
    mesh.setColorAt(i, tint.setRGB(brightness, brightness, brightness))
  }
  mesh.computeBoundingSphere()
  return mesh
}
