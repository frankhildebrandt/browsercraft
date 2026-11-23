import type { SectionMesh } from './mesher'
import type { World } from './world'
import type { ColumnVoxels } from './column-voxels'
import type { IslandWidth } from './island-size'
import type { IslandOutline } from './island-outlines'
import type { IslandBiome } from './biomes'

interface JobKey { world: string; x: number; z: number; revision: number }
export type Job = JobKey & { width: IslandWidth; generator: number } & (
  { kind: 'generate'; seed: string; shape: IslandOutline; biome: IslandBiome } |
  { kind: 'mesh'; data: ColumnVoxels; neighbors: Array<ColumnVoxels | undefined> }
)
export type Reply = JobKey & (
  { kind: 'generate'; data: Uint16Array<ArrayBuffer> } |
  { kind: 'mesh'; sections: readonly SectionMesh[] }
)

export function applyReply(world: World, reply: Reply): boolean {
  if (reply.world !== world.id) return false
  return reply.kind === 'generate'
    ? world.acceptData(reply.x, reply.z, reply.revision, reply.data)
    : world.acceptMesh(reply.x, reply.z, reply.revision)
}
