import { cylinderEntry } from 'slop3.js/geometry/intersections'
import type { BlockReader, Vec3 } from '../../world/grid'
import type { AllyCard } from './ally-wire'
import { classStats } from './classes'
import type { ClassId } from './classes'
import { sightClear } from './sight'

/** Blocks within which friendly spells reach a companion. */
const ALLY_RANGE = 28
/** The body of a companion around its chest; it is aimed at generously, since helping must not be a matter of precision. */
const REACH_RADIUS = .9
const BELOW_CHEST = 1.3
const ABOVE_CHEST = 1.2

/** What the HUD shows of a companion. */
export interface AllyView {
  readonly id: string
  readonly name: string
  readonly classId: ClassId
  readonly level: number
  readonly health: number
  readonly maxHealth: number
  readonly fighting: boolean
  /** Friendly spells reach it. */
  readonly near: boolean
  /** Friendly spells go to it. */
  readonly chosen: boolean
}

/** Where a companion is and what it is called, as far as the client knows. */
interface AllyPresence {
  name(id: string): string | undefined
  /** The chest of a character in view, the own one included. */
  locate(id: string): Vec3 | undefined
}

interface Reachable { readonly id: string; readonly health: number; readonly chest: Vec3 }
/** Where the player looks from, and the island in between. */
interface LookOut { readonly eye: Vec3; readonly read: BlockReader }

const blocksBetween = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** The first companion the look ray meets within `reach`. */
function nearestOnRay(eye: Vec3, direction: Vec3, reach: number, companions: readonly Reachable[]) {
  let nearest = reach, found: string | undefined
  for (const { id, chest: [x, y, z] } of companions) {
    const distance = cylinderEntry(eye, direction, { x, z, low: y - BELOW_CHEST, high: y + ABOVE_CHEST, radius: REACH_RADIUS }, REACH_RADIUS)
    if (distance === undefined || distance > nearest) continue
    nearest = distance
    found = id
  }
  return found
}

/** The companion with the least health, if it has less than `ownHealth`. */
function neediest(ownHealth: number, companions: readonly Reachable[]) {
  let least = ownHealth, found: string | undefined
  for (const { id, health } of companions) {
    if (health >= least) continue
    least = health
    found = id
  }
  return found
}

/** The companions on the island: how they are and which of them friendly spells go to. */
export class Allies {
  private cards: readonly AllyCard[] = []
  /** The companion friendly spells go to; without one they go to the character itself. */
  recipient?: string

  constructor(private readonly presence: AllyPresence) {}

  /** Take over how the companions are. Returns those known before that have just been drawn into a fight. */
  receive(cards: readonly AllyCard[]): string[] {
    const calm = new Set(this.cards.flatMap(([id, , , , fighting]) => fighting ? [] : [id]))
    this.cards = cards
    return cards.flatMap(([id, , , , fighting]) => fighting && calm.has(id) ? [id] : [])
  }

  /** Health of the companion `id` in percent. */
  health(id: string) { return this.cards.find(([other]) => other === id)?.[3] }

  clear() {
    this.cards = []
    this.recipient = undefined
  }

  /**
   * Choose whom friendly spells of the character `self` go to: the companion under the look ray before the block at
   * `blockDistance`, else the one in sight that is worse off than the character with its `ownHealth` in percent.
   */
  aim(self: string, ownHealth: number, { eye, read }: LookOut, direction: Vec3, blockDistance: number) {
    const own = this.presence.locate(self)
    const reachable = this.cards.flatMap(([id, , , health]) => {
      const chest = health > 0 ? this.presence.locate(id) : undefined
      return own && chest && blocksBetween(own, chest) <= ALLY_RANGE && sightClear(read, eye, chest) ? [{ id, health, chest }] : []
    })
    this.recipient = nearestOnRay(eye, direction, blockDistance, reachable) ?? neediest(ownHealth, reachable)
  }

  /** The companions as seen by the character `self`, in the order the island lists them. */
  views(self: string): AllyView[] {
    const own = this.presence.locate(self)
    return this.cards.flatMap(([id, classId, level, percent, fighting]) => {
      const name = this.presence.name(id), chest = this.presence.locate(id)
      if (name === undefined) return []
      const { maxHealth } = classStats(classId, level)
      const near = Boolean(own && chest && blocksBetween(own, chest) <= ALLY_RANGE)
      return [{ id, name, classId, level, health: Math.ceil(percent / 100 * maxHealth), maxHealth, fighting, near, chosen: id === this.recipient }]
    })
  }
}
