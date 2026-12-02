import { blocks, isCampfire, isChest } from '../blocks/catalog'
import type { BlockUseLink } from '../blocks/block-type'
import { itemInfo } from '../items/catalog'
import { Block } from '../world/block-ids'
import type { BlockTransition } from '../world/block-change'
import { doorId, doorStates } from '../world/construction'
import { architectureStates, toggledGate } from '../world/architecture-blocks'
import { blockShapes } from '../world/collision-shape'
import { doorAt } from '../world/doors'
import type { Vec3 } from '../world/grid'
import { REACH, raycast } from '../world/raycast'
import type { Hit } from '../world/raycast'
import { bodyIntersects } from './player'
import type { Session } from './session'
import { stationFor } from './crafting'
import { useWeatherRecorder } from './interaction/weather-record'
import { readHourDial } from './interaction/hour-dial'
import { useLeyStone } from './interaction/ley-gate'
import { BlockMining } from './interaction/block-mining'
import { BlockPlacement } from './interaction/block-placement'
import type { Placement } from './interaction/block-placement'
import type { InteractionFeedback } from './interaction/feedback'
import { lightsCharge } from './tnt/igniter'

interface Actions { mine: boolean; place: boolean; force: boolean; interact?: boolean }

const silentFeedback: InteractionFeedback = {
  notice() {}, changed() {}, fireChanged() {}, useStation() {},
}

export class InteractionSystem {
  hit: Hit | null = null
  private readonly mining: BlockMining
  private readonly building: BlockPlacement
  placement = ''
  preview?: { cell: Vec3; block: number; allowed: boolean }
  private cooldownPlace = 0
  private placeHeld = false
  private usedFurniture = false

  constructor(private readonly session: Session, private readonly feedback: InteractionFeedback = silentFeedback) {
    this.mining = new BlockMining(session, feedback)
    this.building = new BlockPlacement(session, feedback)
  }

  get progress() { return this.mining.progress }
  set progress(value: number) { this.mining.progress = value }

  reset() {
    this.hit = null
    this.placement = ''
    this.preview = undefined
    this.mining.reset()
    this.cooldownPlace = 0
    this.placeHeld = false
    this.usedFurniture = false
  }

  stopMining() { this.mining.stop() }

  aim() {
    const { player, world } = this.session
    const targetWater = this.session.creative && this.session.selectedId === Block.Water
    this.hit = raycast(player.eye, player.direction, (x, y, z) =>
      world.inBounds(x, y, z) ? world.voxelAt(x, y, z) : Block.Air, REACH, targetWater)
    const plan = this.hit && !lightsCharge(this.session.selectedId, this.hit.block) ? this.building.plan(this.hit) : null
    this.placement = this.hit && plan ? this.actionReason(this.hit, plan) : ''
    this.preview = plan && itemInfo(this.session.selectedId)?.block !== undefined
      ? { cell: plan.cell, block: plan.block, allowed: !this.placement } : undefined
  }

  step(actions: Actions, dt: number, expected?: Vec3 | null) {
    const interact = actions.interact ?? !this.placeHeld
    this.placeHeld = actions.place
    if (actions.place && interact) this.usedFurniture = false
    this.mining.elapse(dt)
    this.cooldownPlace = Math.max(0, this.cooldownPlace - dt)
    if (expected === null) {
      this.stopMining()
      return
    }
    this.aim()
    const hit = expected === undefined || expected?.every((value, axis) => value === this.hit?.cell[axis]) ? this.hit : null
    if (actions.mine && hit) {
      if (this.mining.advance(hit, dt)) {
        this.aim()
        return
      }
    } else {
      this.stopMining()
    }
    if (actions.place && hit && !this.cooldownPlace && !this.usedFurniture) {
      this.cooldownPlace = .2
      this.use(hit, actions.force, interact)
    }
  }

  private place(hit: Hit) {
    const { selectedId } = this.session
    const plan = this.building.plan(hit)
    if (!this.building.apply(plan)) return
    this.stopMining()
    this.session.advance(2)
    this.feedback.changed(plan.cell, hit.face, selectedId, true)
    this.aim()
  }

  private actionReason(hit: Hit, plan: Placement) {
    if (itemInfo(this.session.selectedId)?.tool?.kind === 'hoe') return this.tillReason(hit)
    if (itemInfo(this.session.selectedId)?.tool?.kind === 'firestarter') return this.session.fire.ignitionReason(hit.cell)
    return this.building.reason(plan)
  }

  private use(hit: Hit, force: boolean, interact: boolean) {
    const { fire, selectedId, creative } = this.session
    const gate = toggledGate(hit.block)
    const replacement = blocks[hit.block]?.useReplacement ?? gate
    const inspection = blocks[hit.block]?.inspection
    if (!force && inspection === 'ley') {
      if (!interact) return
      this.usedFurniture = true
      useLeyStone(this.session, hit.cell, this.feedback)
    } else if (!force && inspection === 'weather-record') {
      if (!interact) return
      this.usedFurniture = true
      this.feedback.notice(useWeatherRecorder(this.session, hit.cell))
    } else if (!force && stationFor(hit.block) && !creative) this.feedback.useStation(hit.cell)
    else if (!force && lightsCharge(selectedId, hit.block)) this.lightCharge(hit)
    else if (!force && (inspection === 'weather' || inspection === 'sundial')) {
      if (!interact) return
      this.usedFurniture = true
      if (inspection === 'sundial') this.feedback.notice(readHourDial(this.session, hit.cell))
      else this.readWeather()
    } else if (itemInfo(selectedId)?.tool?.kind === 'firestarter') {
      if (force && isCampfire(hit.block)) {
        if (fire.extinguish(hit.cell)) this.feedback.fireChanged(hit.cell, false)
      } else if (fire.light(hit.cell)) this.feedback.fireChanged(hit.cell, true)
      else this.feedback.notice(fire.ignitionReason(hit.cell))
    } else if (!force && isChest(hit.block)) {
      if (!interact) return
      this.usedFurniture = true
      if (fire.has(hit.cell)) this.feedback.notice('Die Kiste brennt.')
      else this.feedback.useChest?.(hit.cell)
    } else if (!force && doorStates[hit.block]) {
      if (!interact) return
      this.usedFurniture = true
      this.toggleDoor(hit)
    } else if (!force && replacement !== undefined) {
      if (!interact) return
      this.usedFurniture = true
      this.replaceFurniture(hit, replacement, gate === undefined ? 'Der Block' : 'Das Zauntor', blocks[hit.block]?.useLinks)
    } else if (selectedId === Block.Air && isCampfire(hit.block)) {
      if (fire.extinguish(hit.cell)) this.feedback.fireChanged(hit.cell, false)
      else this.feedback.notice('Benutze den Feueranzünder, um das Lagerfeuer zu entzünden.')
    } else if (itemInfo(selectedId)?.tool?.kind === 'hoe') this.till(hit)
    else this.place(hit)
  }

  private lightCharge(hit: Hit) {
    const reason = this.feedback.ignite?.(hit.cell) ?? this.session.island.explosives.prime(hit.cell)
    if (reason) return this.feedback.notice(reason)
    this.stopMining()
    this.aim()
  }

  private readWeather() {
    const { weather, weatherTime, time } = this.session
    const now = weather.sample(weatherTime, time)
    const next = weather.forecast(weatherTime, time)
    this.feedback.notice(`${now.label} · Wind ${Math.round(now.wind * 100)} % · Nächster Wetterabschnitt ${next.label}`)
  }

  private toggleDoor(hit: Hit) {
    const { world, player, fire } = this.session
    const door = doorAt(hit.cell, world.read)
    if (!door?.paired) return this.feedback.notice('Die Tür ist beschädigt.')
    const { state, other } = door
    if (fire.has(hit.cell) || fire.has(other)) return this.feedback.notice('Die Tür brennt.')
    const id = doorId(state.kind, state.facing, !state.open, state.upper)
    const box = doorStates[id]?.box
    if ([hit.cell, other].some(cell => bodyIntersects(player.pose.position, cell, box) || this.feedback.occupied?.(cell, box))) {
      return this.feedback.notice('Die Tür ist blockiert.')
    }
    world.set(...hit.cell, id)
    world.set(...other, doorId(state.kind, state.facing, !state.open, !state.upper))
    this.stopMining()
    this.aim()
    this.feedback.barrierChanged?.(hit.cell, id, !state.open)
  }

  private replaceFurniture(hit: Hit, next: number, label: string, links: readonly BlockUseLink[] = []) {
    const { world, player, fire } = this.session
    const transitions: BlockTransition[] = [{ cell: hit.cell, from: hit.block, block: next }]
    for (const link of links) {
      const [x, y, z] = hit.cell, [dx, dy, dz] = link.offset
      transitions.push({ cell: [x + dx, y + dy, z + dz], from: link.from, block: link.to })
    }
    for (const { cell, block, from } of transitions) {
      if (block === from) continue
      if (fire.has(cell)) return this.feedback.notice(`${label} brennt.`)
      if (blocks[block]?.solid && (blockShapes(block, cell, world.read) ?? [undefined]).some(box =>
        bodyIntersects(player.pose.position, cell, box) || this.feedback.occupied?.(cell, box))) {
        return this.feedback.notice(`${label} ist blockiert.`)
      }
    }
    if (links.length ? !world.replaceBlockStates(transitions) : !world.set(...hit.cell, next)) {
      if (links.length) this.feedback.notice(blocks[hit.block]?.useBlockedNotice ?? `${label} klemmt.`)
      return
    }
    this.stopMining()
    this.aim()
    const tone = blocks[next]?.useTone
    if (tone !== undefined) this.feedback.resonated?.(hit.cell, tone)
    const gate = architectureStates.get(next)
    if (gate?.block.form === 'gate') this.feedback.barrierChanged?.(hit.cell, next, gate.open === true)
  }

  private till(hit: Hit) {
    const reason = this.tillReason(hit)
    if (reason) {
      this.feedback.notice(reason)
      return
    }
    const tilled = blocks[hit.block]?.tilled
    if (tilled === undefined || !this.session.world.set(...hit.cell, tilled)) return
    this.stopMining()
    this.feedback.changed(hit.cell, hit.face, tilled, true)
    this.aim()
  }

  private tillReason(hit: Hit): string {
    if (hit.block === Block.TilledEarth) return 'Der Boden ist bereits gehackt.'
    if (hit.face[1] !== 1 || blocks[hit.block]?.tilled === undefined) return 'Visiere Wiesenboden oder Erde von oben an.'
    if (this.session.world.read(...hit.adjacent) !== Block.Air) return 'Über dem Boden muss Luft sein.'
    return ''
  }
}
