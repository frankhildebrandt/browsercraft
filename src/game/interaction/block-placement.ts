import { blocks, isCreativeMaterial, isTorch } from '../../blocks/catalog'
import { architecturePlacement, architectureStates, joinedSlab } from '../../world/architecture-blocks'
import { bedPartner } from '../../world/bed'
import { Block } from '../../world/block-ids'
import { blockShapes, fenceExtensionBlocked, ladderSupported } from '../../world/collision-shape'
import { doorFacing, doorId, doorStates } from '../../world/construction'
import { aboveDoor } from '../../world/doors'
import { UNKNOWN } from '../../world/grid'
import type { Vec3 } from '../../world/grid'
import type { Hit } from '../../world/raycast'
import { isLava } from '../../world/lava-level'
import { torchWall } from '../../world/torch-mount'
import { torchAnchor, torchPlacement, wallTorchDirection } from '../../world/torch-state'
import { canPlantTreeOn, saplings } from '../../world/tree-seeds'
import { WATER_STRENGTH, waterStrength } from '../../world/water-level'
import { bodyIntersects, bodyIntersectsBlock } from '../player'
import type { Session } from '../session'
import type { InteractionFeedback } from './feedback'

export interface Placement { cell: Vec3; block: number; replaces?: number }

export class BlockPlacement {
  constructor(private readonly session: Session, private readonly feedback: Pick<InteractionFeedback, 'occupied' | 'notice'>) {}

  plan(hit: Hit): Placement {
    const { selectedId, player, world } = this.session
    if (selectedId === Block.Water && isLava(hit.block)) return { cell: hit.cell, block: Block.Water, replaces: hit.block }
    const joined = joinedSlab(selectedId, hit.block, hit.face[1])
    if (joined !== undefined) return { cell: hit.cell, block: joined, replaces: hit.block }
    const door = doorStates[selectedId]
    const facing = doorFacing(player.pose.yaw)
    const cell = hit.adjacent
    if (door) return { cell, block: doorId(door.kind, facing) }
    if (isTorch(selectedId)) return { cell, block: torchPlacement(selectedId, hit.face) }
    const placed = blocks[selectedId]?.placementState(facing) ?? selectedId
    const block = architecturePlacement(placed, facing, {
      cell, face: hit.face, height: hit.height, read: world.read,
    })
    return { cell, block }
  }

  reason({ cell, block, replaces }: Placement): string {
    const { selectedId, creative, inventory, selected } = this.session
    const available = creative ? isCreativeMaterial(selectedId) : blocks[selectedId]?.build && inventory.slots[selected]
    if (!available) return 'Wähle einen verfügbaren Baublock.'
    const door = doorStates[selectedId]
    const reason = this.placeCellReason(cell, block, selectedId === Block.Bed || Boolean(door) || saplings.has(block), replaces)
    const partner = bedPartner(cell, block)
    if (!reason && partner) return this.placeCellReason(partner.cell, partner.block, true)
    if (reason || !door) return reason
    return this.placeCellReason(aboveDoor(cell), block, true) ? 'Für die Tür müssen zwei Zellen übereinander frei und trocken sein.' : ''
  }

  private placeCellReason(cell: Vec3, placed: number, dry: boolean, replaces?: number): string {
    const { world, selectedId, player } = this.session
    if (!world.inBounds(...cell)) return 'Hier endet die Welt.'
    if (world.dock.station?.voxel(...cell) !== undefined) return 'Der Startplatz bleibt frei.'
    if (world.dock.voxel(...cell) !== undefined) return 'Der Bootssteg bleibt frei.'
    const existing = world.read(...cell)
    if (existing === UNKNOWN) return 'Der Bereich lädt noch.'
    if (existing !== replaces && existing !== Block.Air && (dry || existing !== Block.Water)) return 'Dieser Platz ist belegt.'
    if (saplings.has(placed)) return canPlantTreeOn(world.read(cell[0], cell[1] - 1, cell[2])) ? ''
      : 'Pflanze den Samen auf Erde, Sand oder natürlichen Boden.'
    if (!ladderSupported(placed, cell, world.read)) return 'Die Leiter braucht eine feste Seitenwand.'
    const mount = wallTorchDirection(placed)
    if (mount !== undefined && !torchWall(world.read(...torchAnchor(cell, mount)))) return 'Die Wandfackel braucht eine feste Seitenwand.'
    if (selectedId === Block.Water && waterStrength(world.voxelAt(...cell)) === WATER_STRENGTH) return 'Diese Zelle ist bereits voll Wasser.'
    if (architectureStates.get(placed)?.block.form === 'roof') {
      if (bodyIntersectsBlock(player.pose.position, cell, placed, world.read)) return 'Du stehst im Bauplatz.'
      if (this.feedback.occupied?.(cell, undefined, placed)) return 'Jemand steht im Bauplatz.'
    } else {
      const parts = architectureStates.has(placed) || isTorch(placed) ? blockShapes(placed, cell, world.read) : undefined
      const bounds = parts ?? [undefined]
      if (bounds.some(part => bodyIntersects(player.pose.position, cell, part))) return 'Du stehst im Bauplatz.'
      if (bounds.some(part => this.feedback.occupied?.(cell, part))) return 'Jemand steht im Bauplatz.'
    }
    if (fenceExtensionBlocked(cell, placed, world.read, (neighbor, arm) => bodyIntersects(player.pose.position, neighbor, arm) ||
      Boolean(this.feedback.occupied?.(neighbor, arm)))) return 'Eine Zaunverbindung ist blockiert.'
    return ''
  }

  apply(plan: Placement): boolean {
    const { cell, block } = plan
    const reason = this.reason(plan)
    if (reason) {
      this.feedback.notice(reason)
      return false
    }
    const { world, selectedId, selected, inventory, creative } = this.session
    const door = doorStates[selectedId]
    if (!world.set(...cell, block)) {
      if (world.read(...cell) === Block.Water) this.feedback.notice('Das Wasser kann hier nicht ausweichen.')
      return false
    }
    if (door) world.set(...aboveDoor(cell), doorId(door.kind, doorStates[block]!.facing, false, true))
    if (!creative) inventory.consume(selected, selectedId)
    return true
  }
}
