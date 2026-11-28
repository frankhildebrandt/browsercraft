import type { Wallet } from '../src/game/wallet/wallet'
import type { ServerMessage } from '../src/multiplayer/protocol'

/**
 * The account wallet as seen from one connected player: every successful change marks the room for saving and
 * tells the player's client the new balance. Room features such as trading pay and charge through this class.
 */
export class MemberWallet {
  constructor(private readonly wallet: Wallet, private readonly send: (message: ServerMessage) => void,
    private readonly changed: () => void) {}

  get balance() { return this.wallet.balance }

  /** Pay `amount` Taler to the player; false when the amount is invalid or would pass the cap. */
  credit(amount: number) { return this.announce(this.wallet.credit(amount), amount) }

  /** Charge the player `amount` Taler; false when the amount is invalid or the balance does not cover it. */
  debit(amount: number) { return this.announce(this.wallet.debit(amount), -amount) }

  private announce(success: boolean, change: number) {
    if (!success) return false
    this.changed()
    this.send({ type: 'wallet', taler: this.wallet.balance, change })
    return true
  }
}
