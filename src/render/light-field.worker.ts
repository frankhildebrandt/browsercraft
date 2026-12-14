import type { ColumnVoxels } from '../world/column-voxels'
import { lightFieldReader, type LightFieldRequest, type LightFieldResult } from './light-field-request'
import { TerrainLightField } from './terrain-light-field'

/** Column snapshots the main thread sent, kept until a request no longer lists them. */
const columns = new Map<string, ColumnVoxels>()
let field: TerrainLightField | undefined

const scope = self as unknown as DedicatedWorkerGlobalScope
scope.onmessage = ({ data }: MessageEvent<LightFieldRequest>) => {
  for (const [key, snapshot] of data.columns) columns.set(key, snapshot)
  const keep = new Set(data.keep)
  for (const key of columns.keys()) if (!keep.has(key)) columns.delete(key)
  if (field?.width !== data.width || field.height !== data.height) {
    field = new TerrainLightField(data.width, data.height, data.pixels)
  } else field.pixels = data.pixels
  const read = lightFieldReader(columns, data.origin, data.width, ...data.bounds)
  field.rebuildPacked(read, data.origin, data.sources)
  const result: LightFieldResult = { id: data.id, pixels: field.pixels }
  scope.postMessage(result, [result.pixels.buffer])
}
