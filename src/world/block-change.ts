import type { Vec3 } from './grid'

export interface BlockWrite {
  cell: Vec3
  block: number
}

export interface BlockTransition extends BlockWrite {
  from: number
}

export type BlockChange = BlockWrite & (
  { kind: 'edit' } |
  { kind: 'gravity'; driftFrom?: Vec3 } |
  { kind: 'growth' } |
  { kind: 'pickup' } |
  { kind: 'lava' } |
  { kind: 'blast' }
)
