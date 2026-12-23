import type { Sprite, Vector3 } from 'three'
import { decodeAppearance } from '../characters/appearance'
import { npcChores } from '../game/npcs/npc-chores'
import type { NpcFigure } from '../game/npcs/npc-roster'
import type { QuestMark } from '../game/quests/quest-marks'
import { questMarkSprite } from './quest-mark-sprite'
import { npcRoles, npcTitle } from '../game/npcs/npc-roles'
import { NPC_WALK_SPEED } from '../game/npcs/npc-walker'
import { Avatars } from './avatars'
import type { AvatarPeer } from './avatars'
import { sizeLabel } from './label-size'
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
/** Space between the name tag and a quest mark, so the mark floats clear of the tag when it shows. */
const MARK_LIFT = .5
const MARK_BOB = .06
const MARK_BOB_SPEED = 2.2
/** How fast the quest marks shrink away when a fight begins and come back after it. */
const HUSH_RATE = 7

interface Bubble { readonly sprite: Sprite; age: number }

const key = (id: number) => `npc-${id}`

/** NPCs drawn with the player rigs: a role name tag up close or when aimed at, and speech bubbles when they talk. */
export class NpcFigures {
  private readonly cards = new Map<string, NpcFigure>()
  private readonly bubbles = new Map<number, Bubble>()
  /** Seconds until the next work swing of every working NPC. */
  private readonly swings = new Map<string, number>()
  private marks: ReadonlyMap<number, QuestMark> = new Map()
  private readonly markSprites = new Map<number, Sprite>()
  /** Whether the player fights, so that signs over peaceful heads would cover its foes. */
  hushed = false
  private presence = 1
  private clock = 0
  private readonly avatars: Avatars
  private focused?: string
  get object() { return this.avatars.object }

  constructor() {
    this.avatars = new Avatars(undefined, {
      nameplate: id => this.nameplate(id),
      showLabel: (id, distanceSquared) => id === this.focused || !this.hushed && distanceSquared < LABEL_RANGE ** 2,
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
    this.placeMarks()
  }

  /** Show `marks` above the heads of the NPCs that have a quest for the player. */
  mark(marks: ReadonlyMap<number, QuestMark>) {
    this.marks = marks
    this.placeMarks()
  }

  /** Put every mark on its NPC, replacing changed ones and following figures that were rebuilt. */
  private placeMarks() {
    for (const [id, sprite] of this.markSprites) {
      const anchor = this.avatars.anchor(key(id))
      if (this.marks.get(id) === sprite.userData.mark && anchor?.node === sprite.parent) continue
      sprite.removeFromParent()
      this.markSprites.delete(id)
    }
    for (const [id, mark] of this.marks) {
      const anchor = this.avatars.anchor(key(id))
      if (!anchor || this.markSprites.has(id)) continue
      const sprite = questMarkSprite(mark)
      sprite.userData.base = anchor.top + MARK_LIFT
      sprite.position.y = sprite.userData.base
      anchor.node.add(sprite)
      this.markSprites.set(id, sprite)
    }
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
    this.clock += dt
    this.presence += (Number(!this.hushed) - this.presence) * Math.min(1, dt * HUSH_RATE)
    for (const [id, sprite] of this.markSprites) {
      sprite.position.y = sprite.userData.base + Math.sin(this.clock * MARK_BOB_SPEED + id) * MARK_BOB
      sizeLabel(sprite, eye)
      sprite.scale.multiplyScalar(this.presence)
      sprite.visible = this.presence > .03
    }
    this.avatars.update(dt, eye)
    for (const [id, bubble] of this.bubbles) {
      bubble.age += dt
      if (bubble.sprite.parent) sizeLabel(bubble.sprite, eye)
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
