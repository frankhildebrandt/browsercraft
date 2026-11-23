import type { Vec3 } from './grid'

export interface BlockWrite {
  cell: Vec3
  block: number
}

export type BlockChange = BlockWrite & (
  { kind: 'edit' } |
  { kind: 'gravity'; driftFrom?: Vec3 } |
  { kind: 'growth' } |
  { kind: 'pickup' } |
  { kind: 'lava' }
)
