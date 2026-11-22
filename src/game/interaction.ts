import { Block, Item, blocks, isCreativeMaterial, itemInfo, pickTier } from '../world/blocks'
import { dockVoxel } from '../world/dock'
import { UNKNOWN, inBounds } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { WATER_STRENGTH, waterStrength } from '../world/water-level'
import { REACH, raycast } from '../world/raycast'
import type { Hit } from '../world/raycast'
import { bodyIntersects } from './player'
import type { Session } from './session'

interface Actions { mine: boolean; place: boolean; force: boolean }
interface Feedback {
  notice(message: string): void
  changed(cell: Vec3, face: Vec3, id: number, placed: boolean): void
  fireChanged(cell: Vec3, lit: boolean): void
  useBench(cell: Vec3): void
  occupied?(cell: Vec3): boolean
}

export const toolName = (tier: number) => tier === 1 ? 'Holzspitzhacke' : 'Steinspitzhacke'

export class InteractionSystem {
  hit: Hit | null = null
  progress = 0
  placement = ''
  private target = ''
  private cooldownMine = 0
  private cooldownPlace = 0

  constructor(private readonly session: Session, private readonly feedback: Feedback) {}

  reset() {
    this.hit = null
    this.progress = 0
    this.placement = ''
    this.target = ''
    this.cooldownMine = 0
    this.cooldownPlace = 0
  }

  stopMining() {
    this.target = ''
    this.progress = 0
  }

  aim() {
    const { player, world } = this.session
    const targetWater = this.session.mode === 'free' && this.session.selectedId === Block.Water
    this.hit = raycast(player.eye, player.direction, (x, y, z) =>
      inBounds(x, y, z) ? world.voxelAt(x, y, z) : Block.Air, REACH, targetWater)
    this.placement = this.hit ? this.actionReason(this.hit) : ''
  }

  step(actions: Actions, dt: number, expected?: Vec3 | null) {
    this.cooldownMine = Math.max(0, this.cooldownMine - dt)
    this.cooldownPlace = Math.max(0, this.cooldownPlace - dt)
    if (expected === null) {
      this.stopMining()
      return
    }
    this.aim()
    const hit = expected === undefined || expected?.every((value, axis) => value === this.hit?.cell[axis]) ? this.hit : null
    if (actions.mine && hit) {
      if (this.mine(hit, dt)) {
        this.aim()
        return
      }
    } else {
      this.stopMining()
    }
    if (actions.place && hit && !this.cooldownPlace) {
      this.cooldownPlace = .2
      this.use(hit, actions.force)
    }
  }

  private mine(hit: Hit, dt: number): boolean {
    const { world, mode, selected, selectedId, inventory } = this.session
    const block = blocks[hit.block]
    const key = `${hit.cell.join(',')}:${selected}:${selectedId}`
    if (this.target !== key) this.progress = 0
    this.target = key
    if (this.cooldownMine) return false
    if (!Number.isFinite(block.hardness) && !(mode === 'free' && hit.block === Block.Water)) {
      this.noticeMine('Grundgestein bleibt fest.')
      return false
    }
    const tier = pickTier(selectedId)
    if (mode === 'collect' && tier < block.tier) {
      this.noticeMine(`Benötigt ${toolName(block.tier)}.`)
      return false
    }
    if (mode === 'collect') {
      const tool = itemInfo(selectedId)?.tool
      const speed = tool && tool.kind === block.preferredTool ? 2.75 : block.tier && tier === 2 ? 1.85 : 1
      this.progress += dt * speed / block.hardness
      if (this.progress < 1) return false
    }
    const next = mode === 'collect' ? inventory.plan([], { id: block.drop, count: 1 }) : null
    if (mode === 'collect' && !next) {
      this.noticeMine('Inventar voll. Der Block bleibt erhalten.')
      return false
    }
    if (!world.set(...hit.cell, Block.Air)) return false
    this.session.fire.extinguish(hit.cell)
    if (next) inventory.slots = next
    this.cooldownMine = .16
    this.stopMining()
    this.session.advance(1)
    this.feedback.changed(hit.cell, hit.face, hit.block, false)
    return true
  }

  private place(hit: Hit) {
    const reason = this.placeReason(hit.adjacent)
    if (reason) {
      this.feedback.notice(reason)
      return
    }
    const { world, selectedId, selected, inventory, mode } = this.session
    if (!world.set(...hit.adjacent, selectedId)) {
      if (world.read(...hit.adjacent) === Block.Water) this.feedback.notice('Das Wasser kann hier nicht ausweichen.')
      return
    }
    if (mode === 'collect') inventory.consume(selected, selectedId)
    this.stopMining()
    this.session.advance(2)
    this.feedback.changed(hit.adjacent, hit.face, selectedId, true)
    this.aim()
  }

  private actionReason(hit: Hit) {
    if (this.session.selectedId === Item.Hoe) return this.tillReason(hit)
    if (this.session.selectedId === Item.Firestarter) return this.session.fire.ignitionReason(hit.cell)
    return this.placeReason(hit.adjacent)
  }

  private use(hit: Hit, force: boolean) {
    const { fire, selectedId, mode } = this.session
    if (selectedId === Item.Firestarter) {
      if (force && hit.block === Block.Campfire) {
        if (fire.extinguish(hit.cell)) this.feedback.fireChanged(hit.cell, false)
      } else if (fire.light(hit.cell)) this.feedback.fireChanged(hit.cell, true)
      else this.feedback.notice(fire.ignitionReason(hit.cell))
    } else if (selectedId === Block.Air && hit.block === Block.Campfire) {
      if (fire.extinguish(hit.cell)) this.feedback.fireChanged(hit.cell, false)
      else this.feedback.notice('Benutze den Feueranzünder, um das Lagerfeuer zu entzünden.')
    } else if (!force && hit.block === Block.Bench && mode === 'collect') this.feedback.useBench(hit.cell)
    else if (selectedId === Item.Hoe) this.till(hit)
    else this.place(hit)
  }

  private till(hit: Hit) {
    const reason = this.tillReason(hit)
    if (reason) {
      this.feedback.notice(reason)
      return
    }
    if (!this.session.world.set(...hit.cell, Block.TilledEarth)) return
    this.stopMining()
    this.feedback.changed(hit.cell, hit.face, Block.TilledEarth, true)
    this.aim()
  }

  private tillReason(hit: Hit): string {
    if (hit.block === Block.TilledEarth) return 'Der Boden ist bereits gehackt.'
    if (hit.face[1] !== 1 || (hit.block !== Block.Meadow && hit.block !== Block.Earth)) return 'Visiere Wiesenboden oder Erde von oben an.'
    if (this.session.world.read(...hit.adjacent) !== Block.Air) return 'Über dem Boden muss Luft sein.'
    return ''
  }

  private placeReason(cell: Vec3): string {
    const { world, selectedId, player, mode, inventory, selected } = this.session
    if (!inBounds(...cell)) return 'Hier endet die Welt.'
    if (dockVoxel(...cell) !== undefined) return 'Der Bootssteg bleibt frei.'
    const existing = world.read(...cell)
    if (existing === UNKNOWN) return 'Der Bereich lädt noch.'
    if (existing !== Block.Air && existing !== Block.Water) return 'Dieser Platz ist belegt.'
    const available = mode === 'free' ? isCreativeMaterial(selectedId) : blocks[selectedId]?.build && inventory.slots[selected]
    if (!available) return 'Wähle einen verfügbaren Baublock.'
    if (selectedId === Block.Water && waterStrength(world.voxelAt(...cell)) === WATER_STRENGTH) return 'Diese Zelle ist bereits voll Wasser.'
    if (bodyIntersects(player.pose.position, cell)) return 'Du stehst im Bauplatz.'
    if (this.feedback.occupied?.(cell)) return 'Jemand steht im Bauplatz.'
    return ''
  }

  private noticeMine(message: string) {
    this.stopMining()
    this.cooldownMine = .7
    this.feedback.notice(message)
  }
}
