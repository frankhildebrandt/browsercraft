import type { SectionMesh } from './mesher'
import type { World } from './world'

interface JobKey { world: string; x: number; z: number; revision: number }
export type Job = JobKey & (
  { kind: 'generate'; seed: string; generator: number } |
  { kind: 'mesh'; data: Uint16Array<ArrayBuffer>; neighbors: Array<Uint16Array<ArrayBuffer> | undefined> }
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
