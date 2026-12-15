import { canopy, type CanopyBand } from 'slop3.js/geometry/canopy'
import { treeInstances } from 'slop3.js/three/trees'
import { BufferAttribute, BufferGeometry } from 'three'
import type { MeshLambertMaterial } from 'three'
import { Block } from '../world/block-ids'
import { TREE_LOD_ROOT_DEPTH } from '../world/forest-overview'
import type { ForestBatch } from '../world/forest-overview'
import { faceTile } from '../world/tiles'
import type { TreeKind } from '../world/tree-crowns'

const PALM_HUB = .94
const crowns: Record<TreeKind, readonly CanopyBand[]> = {
  oak: [[.43, 1.7], [.62, 3.28], [.83, 3.05], [1, 1.12]],
  spruce: [[.41, 3.08], [.54, 3.02], [.54, 2.02], [.73, 1.94], [.73, .9], [1, .47]],
  poplar: [[.36, .76], [.44, 1.94], [.65, 1.86], [.65, 1.16], [.90, 1.0], [1, .44]],
  willow: [[.44, 3.33], [.73, 3.42], [1, 1.95]],
  palm: [[.82, .68], [PALM_HUB, 1.15], [1, .65]],
  jungle: [[.59, 1.82], [.78, 3.42], [.91, 3.1], [1, 1.69]],
  'pine-scrub': [[.51, 1.62], [.7, 3.15], [.89, 2.53], [1, .93]],
}

function treeGeometry({ kind, log, leaves, snow }: ForestBatch, palette: Uint8Array, sides: 4 | 8) {
  const bark = faceTile(log, 0) * 3
  const leaf = faceTile(leaves, 1) * 3
  const frost = faceTile(Block.Snow, 1) * 3
  const crown = crowns[kind]
  const { positions, colors } = canopy({
    sides, crown, trunk: [[0, .46], [crown[0][0] + .12, .38]],
    fronds: kind === 'palm'
      ? { base: [PALM_HUB, .45], middle: [.98, 1.8], tip: [.76, 3.6], halfWidth: .66 }
      : undefined,
  }, (height, foliage) => {
    const cover = foliage && snow ? Math.min(.94, Math.max(0, (height - .86) * 6.8)) : 0
    const shade = foliage ? .78 + .22 * height : .81
    const tile = foliage ? leaf : bark
    const channel = (i: number) => shade * (palette[tile + i] * (1 - cover) + palette[frost + i] * cover) / 255
    return [channel(0), channel(1), channel(2)]
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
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
    return treeInstances(model, this.material, batch.instances, { rootDepth: TREE_LOD_ROOT_DEPTH, hub: PALM_HUB })
  }
}
