import type { OnlineClient } from '../multiplayer/client'
import type { ChestCommand } from '../multiplayer/protocol'
import type { TradeSide } from './trade/trade-deal'
import type { UI } from '../ui/ui'
import { isCreativeMaterial } from '../blocks/catalog'
import type { Sound } from './audio'
import type { Session } from './session'

/** Forward world and inventory changes to the authoritative server. */
export class InventoryCommands {
  constructor(private readonly session: Session, private readonly ui: Pick<UI, 'updateInventory'>,
    private readonly audio: Pick<Sound, 'play'>, private readonly online: OnlineClient) {}

  assign(slot: number, id: number) {
    if (this.session.assign(slot, id)) {
      if (isCreativeMaterial(id)) this.session.advance(4)
      this.audio.play('ui')
    }
    this.ui.updateInventory(this.session)
  }

  move(from: number, to: number) {
    if (!this.session.creative) this.online.command({ type: 'move', from, to })
  }

  chest(command: ChestCommand) {
    if (this.session.chestView) this.online.command(command)
  }

  craft(index: number, amount: number) {
    if (!this.session.creative) this.online.command({ type: 'craft', recipe: index, amount })
  }

  lightFurnace() {
    if (!this.session.creative && this.session.activeStation === 'furnace') this.online.command({ type: 'furnace-light' })
  }

  /** Ask the trader `npc` to sell `count` of `item` to the player or to buy them from it. */
  trade(npc: number, side: TradeSide, item: number, count: number) {
    if (!this.session.creative) this.online.command({ type: 'trade', npc, item, side, count })
  }

  /** Ask the server to merge and order the backpack behind the hotbar. */
  sort() {
    if (!this.session.creative) this.online.command({ type: 'sort' })
  }
}
