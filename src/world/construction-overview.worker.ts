import { constructionMesh } from './construction-overview'
import type { ConstructionMesh } from './construction-overview'
import type { Vec3 } from './grid'

export type ConstructionRequest = { palette: Uint8Array } | {
  coord: Vec3; revision: number; cells: Float64Array<ArrayBuffer>
}
export type ConstructionReply = { revision: number; mesh: ConstructionMesh }

const scope = self as DedicatedWorkerGlobalScope
let palette: Uint8Array
scope.onmessage = ({ data }: MessageEvent<ConstructionRequest>) => {
  if ('palette' in data) {
    palette = data.palette
    return
  }
  const mesh = constructionMesh(data.coord, data.cells, palette)
  scope.postMessage({ revision: data.revision, mesh } satisfies ConstructionReply,
    [mesh.positions.buffer, mesh.normals.buffer, mesh.colors.buffer, mesh.tiles.buffer, mesh.shades.buffer, mesh.indices.buffer])
}
