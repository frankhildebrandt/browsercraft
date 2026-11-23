import { doorKinds } from '../blocks/definitions/doors/catalog'
import type { DoorBlock } from '../blocks/families/door-block'
import type { Box } from '../blocks/geometry'
import type { Vec3 } from './grid'

export { doorKinds }

export function doorId(kind: DoorBlock, facing: number, open = false, upper = false) {
  return kind.stateId(facing, open, upper)
}

export const doorFacing = (yaw: number) => (Math.round(yaw / (Math.PI / 2)) + 6) % 4

function indexDoorPanels() {
  const panels: ReturnType<DoorBlock['panel']>[] = []
  for (const door of doorKinds) {
    for (let offset = 0; offset < door.stateCount; offset++) panels[door.id + offset] = door.panel(offset)
  }
  return panels
}

export const doorStates: ReadonlyArray<ReturnType<DoorBlock['panel']> | undefined> = indexDoorPanels()

export function boxOverlapsCell(min: Vec3, max: Vec3, cell: Vec3, box?: Box) {
  return cell.every((value, axis) => max[axis] > value + (box?.[0][axis] ?? 0) + 1e-5 &&
    min[axis] < value + (box?.[1][axis] ?? 1) - 1e-5)
}
