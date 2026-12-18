import { blocks, isChest } from '../../blocks/catalog'
import { itemInfo } from '../../items/catalog'
import { expeditionResources } from '../../items/expedition-resources'
import { toolName } from '../../items/tool'
import { doorAt, removeDoor } from '../../world/doors'
import { foodByBlock } from '../../world/foods'
import { isLava } from '../../world/lava-level'
import { leafLitter } from '../../world/tree-seeds'
import type { Hit } from '../../world/raycast'
import type { Session } from '../session'
import { planLeafPickup } from '../leaf-pickups'
import type { InteractionFeedback } from './feedback'

export class BlockMining {
  progress = 0
  private target = ''
  private cooldown = 0

  constructor(private readonly session: Session, private readonly feedback: Pick<InteractionFeedback, 'changed' | 'notice'>) {}

  stop() {
    this.target = ''
    this.progress = 0
  }

  reset() {
    this.stop()
    this.cooldown = 0
  }

  elapse(dt: number) { this.cooldown = Math.max(0, this.cooldown - dt) }

  advance(hit: Hit, dt: number): boolean {
    const { world, creative, selected, selectedId, inventory } = this.session
    const block = blocks[hit.block]
    const key = `${hit.cell.join(',')}:${hit.block}:${selected}:${selectedId}`
    if (this.target !== key) this.progress = 0
    this.target = key
    if (this.cooldown) return false
    if (world.dock.station?.voxel(...hit.cell) !== undefined) {
      this.noticeMine('Die Raketenstation ist geschützt.')
      return false
    }
    if (isChest(hit.block) && world.chests.hasItems(hit.cell)) {
      this.noticeMine('Leere die Kiste zuerst.')
      return false
    }
    if (creative ? !block.creativeRemoval : !Number.isFinite(block.hardness)) {
      this.noticeMine(block.dock ? 'Der Bootssteg ist unzerstörbar.' :
        isLava(hit.block) ? 'Lava kann nur im freien Bauen entfernt werden.' : 'Grundgestein bleibt fest.')
      return false
    }
    if (!creative) {
      const tool = itemInfo(selectedId)?.tool
      if (!block.acceptsTool(tool)) {
        this.noticeMine(`Benötigt ${toolName(block.tier)}.`)
        return false
      }
      this.progress += dt / block.miningSeconds(tool)
      if (this.progress < 1) return false
    }
    const litter = leafLitter.get(hit.block)
    const output = { id: block.drop, count: block.dropCount ?? 1 }
    const next = creative ? null : litter ? planLeafPickup(inventory, litter)
      : inventory.plan([], output)
    if (!creative && !next) {
      this.noticeMine('Inventar voll. Der Block bleibt erhalten.')
      return false
    }
    const door = doorAt(hit.cell, world.read)
    if (!removeDoor(world, hit.cell)) return false
    this.session.fire.extinguish(hit.cell)
    if (door?.paired) this.session.fire.extinguish(door.other)
    if (next) inventory.slots = next
    this.cooldown = .16
    this.stop()
    this.session.advance(1)
    this.feedback.changed(hit.cell, hit.face, hit.block, false)
    const resource = foodByBlock.get(hit.block) ?? expeditionResources.get(output.id)
    if (resource && next) this.feedback.notice(`${resource.name} eingesammelt.`)
    if (litter?.seeds && next) this.feedback.notice(`Laub und ${litter.seed.name} eingesammelt.`)
    return true
  }

  private noticeMine(message: string) {
    this.stop()
    this.cooldown = .7
    this.feedback.notice(message)
  }
}
