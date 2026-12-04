import type { Vec3 } from '../../world/grid'
import type { Box } from '../../blocks/geometry'

export interface InteractionFeedback {
  notice(message: string): void
  changed(cell: Vec3, face: Vec3, id: number, placed: boolean): void
  fireChanged(cell: Vec3, lit: boolean): void
  useStation(cell: Vec3): void
  useChest?(cell: Vec3): void
  barrierChanged?(cell: Vec3, id: number, open: boolean): void
  leyTravel?(gate: Vec3): boolean
  resonated?(cell: Vec3, frequency: number): void
  occupied?(cell: Vec3, box?: Box, block?: number): boolean
  /** Sit or lie down on the seat or bed `block` at `cell`. */
  rest?(cell: Vec3, block: number): void
  /** Light the charge at `cell` for this player; returns why it failed, or an empty string once it burns. */
  ignite?(cell: Vec3): string
}
