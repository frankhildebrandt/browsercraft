import type { AllyCard } from '../src/game/combat/ally-wire'

/** Tells every member how the other fighting characters of the room are, whenever that changed. */
export class AllyWatch {
  private readonly sent = new Map<string, string>()

  forget(listener: string) { this.sent.delete(listener) }

  /** The companions of `listener` among `party`, or undefined while it already knows them all as they are. */
  update(listener: string, party: readonly AllyCard[]): AllyCard[] | undefined {
    const allies = party.filter(([id]) => id !== listener), key = JSON.stringify(allies)
    if ((this.sent.get(listener) ?? '[]') === key) return
    this.sent.set(listener, key)
    return allies
  }
}
