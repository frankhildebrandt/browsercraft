import type { Sprite, Vector3 } from 'three'
import { decodeAppearance } from '../characters/appearance'
import { npcChores } from '../game/npcs/npc-chores'
import type { NpcFigure } from '../game/npcs/npc-roster'
import { npcRoles, npcTitle } from '../game/npcs/npc-roles'
import { NPC_WALK_SPEED } from '../game/npcs/npc-walker'
import { Avatars } from './avatars'
import type { AvatarPeer } from './avatars'
import { disposeLabel, npcNameplate, speechBubble } from './npc-labels'

/** Walking speed of a player, whose stride the walk clips are made for. */
const PLAYER_WALK_SPEED = 4.7
const LABEL_RANGE = 7
const HIDE_BEYOND = 80
const BUBBLE_SECONDS = 7
const BUBBLE_FADE = .6
const BUBBLE_GAP = .08
/** Spreads the first swings of neighbouring workers so they do not hammer in unison. */
const GOLDEN = .618

interface Bubble { readonly sprite: Sprite; age: number }

const key = (id: number) => `npc-${id}`

/** NPCs drawn with the player rigs: a role name tag up close or when aimed at, and speech bubbles when they talk. */
export class NpcFigures {
  private readonly cards = new Map<string, NpcFigure>()
  private readonly bubbles = new Map<number, Bubble>()
  /** Seconds until the next work swing of every working NPC. */
  private readonly swings = new Map<string, number>()
  private readonly avatars: Avatars
  private focused?: string
  get object() { return this.avatars.object }

  constructor() {
    this.avatars = new Avatars(undefined, {
      nameplate: id => this.nameplate(id),
      showLabel: (id, distanceSquared) => id === this.focused || distanceSquared < LABEL_RANGE ** 2,
      hideBeyond: HIDE_BEYOND,
    })
  }

  sync(figures: readonly NpcFigure[]) {
    this.cards.clear()
    for (const figure of figures) this.cards.set(key(figure.id), figure)
    this.avatars.sync(figures.map((figure): AvatarPeer => ({ ...figure, id: key(figure.id),
      pace: figure.motion === 'Walk' ? NPC_WALK_SPEED / PLAYER_WALK_SPEED : undefined })))
    for (const id of this.bubbles.keys()) if (!this.cards.has(key(id))) this.silence(id)
    for (const id of this.swings.keys()) if (!this.cards.get(id)?.chore) this.swings.delete(id)
  }

  /** Show the name tag of the aimed NPC regardless of its distance. */
  focus(id?: number) {
    this.focused = id === undefined ? undefined : key(id)
  }

  /** Let the NPC `id` say `text` in a bubble above its head for a few seconds. */
  say(id: number, text: string) {
    const anchor = this.avatars.anchor(key(id))
    if (!anchor) return
    this.silence(id)
    const sprite = speechBubble(text)
    sprite.position.y = anchor.top + .45 + BUBBLE_GAP
    anchor.node.add(sprite)
    this.bubbles.set(id, { sprite, age: 0 })
  }

  update(dt: number, eye: Vector3) {
    this.work(dt)
    this.avatars.update(dt, eye)
    for (const [id, bubble] of this.bubbles) {
      bubble.age += dt
      bubble.sprite.material.opacity = Math.min(1, (BUBBLE_SECONDS - bubble.age) / BUBBLE_FADE)
      if (bubble.age >= BUBBLE_SECONDS || !bubble.sprite.parent) this.silence(id)
    }
  }

  /** Swing the tools of working NPCs in the rhythm of their chores; still chores such as watching do not swing. */
  private work(dt: number) {
    for (const [id, { id: npc, chore }] of this.cards) {
      const swing = chore ? npcChores[chore].swing : 0
      if (!swing) continue
      const left = (this.swings.get(id) ?? swing * (npc * GOLDEN % 1)) - dt
      if (left <= 0) this.avatars.strike(id)
      this.swings.set(id, left <= 0 ? left + swing : left)
    }
  }

  private silence(id: number) {
    const bubble = this.bubbles.get(id)
    if (!bubble) return
    bubble.sprite.removeFromParent()
    disposeLabel(bubble.sprite)
    this.bubbles.delete(id)
  }

  private nameplate(id: string) {
    const { name, role, avatar } = this.cards.get(id)!
    const presentation = decodeAppearance(avatar)?.features.presentation ?? 0
    return npcNameplate(name, npcTitle(role, presentation), npcRoles[role].icon)
  }
}
