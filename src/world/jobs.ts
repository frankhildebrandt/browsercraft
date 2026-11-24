import type { SectionMesh } from './mesher'
import { columnKey } from './grid'
import type { World } from './world'
import type { ColumnVoxels } from './column-voxels'
import type { IslandWidth } from './island-size'
import type { IslandOutline } from './island-outlines'
import type { IslandBiome } from './biomes'

interface JobKey { world: string; x: number; z: number; revision: number }
export type MeshPass = { kind: 'surface'; eyeY: number } | { kind: 'depth'; layers: readonly number[] }
export type Job = JobKey & { width: IslandWidth; islandDepth?: IslandWidth; generator: number } & (
  { kind: 'generate'; seed: string; shape: IslandOutline; biome: IslandBiome } |
  { kind: 'mesh'; data: ColumnVoxels; neighbors: Array<ColumnVoxels | undefined>; pass?: MeshPass }
)
export type Reply = JobKey & (
  { kind: 'generate'; data: Uint16Array<ArrayBuffer>; oceanFloor?: Int16Array<ArrayBuffer> | null; sections?: ColumnVoxels['sections'] } |
  { kind: 'mesh'; sections: readonly SectionMesh[]; deferred?: readonly number[]; depth?: true }
)

export function applyReply(world: World, reply: Reply): boolean {
  if (reply.world !== world.id) return false
  if (reply.kind === 'mesh' && reply.depth) {
    const column = world.columns.get(columnKey(reply.x, reply.z))
    return column?.revision === reply.revision && column.meshed === reply.revision
  }
  return reply.kind === 'generate'
    ? world.acceptData(reply.x, reply.z, reply.revision, reply.data, reply.oceanFloor, reply.sections)
    : world.acceptMesh(reply.x, reply.z, reply.revision)
}
