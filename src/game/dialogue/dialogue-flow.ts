import { decodeAppearance } from '../../characters/appearance'
import type { Command, NpcDialogue, NpcQuest } from '../../multiplayer/protocol'
import type { Vec3 } from '../../world/grid'
import { npcRoles, npcTitle } from '../npcs/npc-roles'
import type { NpcFigure } from '../npcs/npc-roster'
import type { Pose } from '../player'
import { DialogueCamera } from './dialogue-camera'
import type { DialogueEntry, DialoguePage, DialogueSpeaker } from './dialogue-entries'

/** How far a player may drift from the NPC before the dialogue ends; a little more than the server's talk range. */
const DIALOGUE_RANGE = 6.5
const WALKED_AWAY = 'Das Gespräch ist beendet.'

function speakerOf({ name, role, avatar }: NpcFigure): DialogueSpeaker {
  const presentation = decodeAppearance(avatar)?.features.presentation ?? 0
  return { name, title: npcTitle(role, presentation), icon: npcRoles[role].icon }
}

/** What the dialogue needs from the game around it. */
export interface DialogueHost {
  /** Which screen shows: the dialogue, free play, from which a dialogue opens, or any other. */
  screen(): 'dialogue' | 'playing' | 'other'
  open(): void
  close(): void
  send(command: Command): void
  show(page: DialoguePage, speaker: DialogueSpeaker): void
  notice(text: string): void
  figure(npc: number): NpcFigure | undefined
}

const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/**
 * The course of a dialogue with an NPC on the client: the server's words open it during play and replace its pages,
 * the player's choices go back as commands, the view turns to the speaker, and walking away or losing sight of the
 * NPC ends it.
 */
export class DialogueFlow {
  private page?: DialoguePage
  private readonly camera = new DialogueCamera()

  constructor(private readonly host: DialogueHost) {}

  /** The NPC the player talks to, if a dialogue is open. */
  get npc() { return this.page?.npc }

  /** Show what an NPC said or the quest it presents; a talk opens the dialogue during free play. */
  receive(message: NpcDialogue | NpcQuest) {
    const figure = this.host.figure(message.npc)
    const screen = this.host.screen()
    const opening = screen === 'playing' && message.type === 'npc-dialogue'
    if (!figure || (!opening && (screen !== 'dialogue' || this.page?.npc !== message.npc))) return
    const previous = this.page
    if (message.type === 'npc-quest' && previous?.kind === 'quest' &&
        previous.quest.id === message.quest.id && previous.quest.state === 'available' &&
        (message.quest.state === 'active' || message.quest.state === 'ready')) {
      this.host.send({ type: 'npc-ask', npc: message.npc, topic: 'chat' })
      return
    }
    this.page = message.type === 'npc-dialogue'
      ? { kind: 'talk', npc: message.npc, text: message.text, options: message.options }
      : { kind: 'quest', npc: message.npc, quest: message.quest }
    if (opening) this.host.open()
    this.host.show(this.page, speakerOf(figure))
  }

  /** Carry out the choice of the player. */
  choose(entry: DialogueEntry) {
    if (!this.page) return
    if ('close' in entry.action) this.host.close()
    else this.host.send(entry.action.send)
  }

  /** Forget the dialogue once its screen is gone. */
  end() { this.page = undefined }

  /**
   * Turn the view of `pose` at `eye` toward the speaker and end the dialogue when the speaker is gone or too far
   * away; returns the zoom of the view, which eases back after the dialogue.
   */
  frame(dt: number, pose: Pose, eye: Vec3): number {
    const figure = this.page && this.host.figure(this.page.npc)
    if (this.page && (!figure || distance(figure.pose.position, pose.position) > DIALOGUE_RANGE)) {
      this.host.notice(WALKED_AWAY)
      this.host.close()
    }
    this.camera.step(dt, pose, eye, this.page && figure?.pose.position)
    return this.camera.zoom
  }
}
