import type { OnlineClient } from '../multiplayer/client'
import type { ChestCommand } from '../multiplayer/protocol'
import type { SessionSave } from '../save/session-save'
import type { UI } from '../ui/ui'
import { isCreativeMaterial } from '../blocks/catalog'
import { itemInfo } from '../items/catalog'
import { Block } from '../world/block-ids'
import { woodBase } from '../world/wood-species'
import type { Sound } from './audio'
import { craftRecipe, recipes } from './crafting'
import type { Session } from './session'

/** Route the open inventory's actions to the local session or its authoritative server. */
export class InventoryCommands {
  constructor(private readonly session: Session, private readonly ui: Pick<UI, 'feedback' | 'updateInventory'>,
    private readonly audio: Pick<Sound, 'play'>, private readonly save?: SessionSave, private readonly online?: OnlineClient) {}

  assign(slot: number, id: number) {
    if (this.session.assign(slot, id)) {
      if (isCreativeMaterial(id)) this.session.advance(4)
      this.changed()
    }
    this.ui.updateInventory(this.session)
  }

  move(from: number, to: number) {
    if (this.session.creative) return
    if (this.online) return this.online.command({ type: 'move', from, to })
    if (this.session.inventory.move(from, to)) this.changed()
    this.ui.updateInventory(this.session)
  }

  chest(command: ChestCommand) {
    if (!this.session.chestView) return
    if (this.online) return this.online.command(command)
    const changed = command.type === 'chest-move' ? this.session.moveChest(command.from, command.to)
      : this.session.fillChest(command.slot, command.id)
    if (changed) this.changed()
    else this.ui.feedback('Der Stapel konnte nicht verschoben werden.')
    this.ui.updateInventory(this.session)
  }

  craft(index: number, amount: number) {
    if (this.session.creative) return
    if (this.online) return this.online.command({ type: 'craft', recipe: index, amount })
    const recipe = recipes[index]
    if (!recipe) return this.ui.feedback('Unbekanntes Rezept.')
    const reason = craftRecipe(this.session.inventory, recipe, amount, this.session.activeStation)
    if (reason) return this.ui.feedback(reason)
    this.session.achievementTracker?.add('crafted', recipe.result.count * amount)
    this.session.achievementTracker?.publish()
    if (woodBase(recipe.result.id) === Block.Boards) this.session.advance(4)
    this.changed('craft')
    this.ui.feedback(`${recipe.result.count * amount} × ${itemInfo(recipe.result.id)!.name} ${recipe.station === 'furnace' ? 'geschmolzen' : 'hergestellt'}.`)
    this.ui.updateInventory(this.session)
  }

  private changed(cue: 'ui' | 'craft' = 'ui') {
    this.save?.change()
    this.audio.play(cue)
  }
}
