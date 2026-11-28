import type { NpcIcon } from '../npcs/npc-roles'
import type { QuestState, QuestView } from '../quests/quest-types'
import type { Command, DialogueOption } from '../../multiplayer/protocol'

/** What the NPC of an open dialogue shows: its words with the choices, or one of its quests. */
export type DialoguePage =
  { readonly kind: 'talk'; readonly npc: number; readonly text: string; readonly options: readonly DialogueOption[] } |
  { readonly kind: 'quest'; readonly npc: number; readonly quest: QuestView }

/** Who speaks in a dialogue, as the dialogue panel heads it. */
export interface DialogueSpeaker { readonly name: string; readonly title: string; readonly icon: NpcIcon }

/** Small marker drawn in front of a choice, like the quest marks above quest givers. */
export type EntryMark = `quest-${QuestState}` | 'book' | 'trade' | 'chat' | 'accept' | 'complete' | 'back' | 'abandon' | 'bye'

/** What choosing an entry does: send a command to the server, or end the dialogue. */
export type EntryAction = { readonly send: Command } | { readonly close: true }

/** One numbered choice of a dialogue page; the primary entry also answers to the space bar. */
export interface DialogueEntry {
  readonly label: string
  readonly mark: EntryMark
  readonly action: EntryAction
  readonly primary?: true
}

const farewell: DialogueEntry = { label: 'Auf Wiedersehen', mark: 'bye', action: { close: true } }

function talkEntry(npc: number, option: DialogueOption): DialogueEntry {
  if (option.kind === 'book') return { label: option.title, mark: 'book', action: { send: { type: 'npc-ask', npc, topic: 'book', page: option.page } } }
  if (option.kind === 'trade') return { label: 'Zeig mir deine Waren.', mark: 'trade', action: { send: { type: 'npc-ask', npc, topic: 'trade' } } }
  if (option.kind === 'chat') return { label: 'Erzähl mir mehr.', mark: 'chat', action: { send: { type: 'npc-ask', npc, topic: 'chat' } } }
  const suffix = option.state === 'ready' ? ' (abschließen)' : option.state === 'active' ? ' (unterwegs)' : ''
  return { label: `${option.title}${suffix}`, mark: `quest-${option.state}`,
    action: { send: { type: 'quest', npc, quest: option.quest, action: 'view' } } }
}

function questEntries(npc: number, { id, state }: QuestView): DialogueEntry[] {
  const send = (action: 'accept' | 'complete' | 'abandon'): EntryAction => ({ send: { type: 'quest', npc, quest: id, action } })
  const back: DialogueEntry = { label: state === 'available' ? 'Vielleicht später.' : 'Zurück', mark: 'back',
    action: { send: { type: 'npc-ask', npc, topic: 'chat' } } }
  if (state === 'available') return [{ label: 'Auftrag annehmen', mark: 'accept', action: send('accept'), primary: true }, back]
  if (state === 'ready') return [{ label: 'Auftrag abschließen', mark: 'complete', action: send('complete'), primary: true }, back]
  if (state === 'active') return [{ ...back, primary: true }, { label: 'Auftrag aufgeben', mark: 'abandon', action: send('abandon') }]
  return [{ ...back, label: 'Weiter', primary: true }, farewell]
}

/**
 * The numbered choices of a dialogue page: on the talk page the NPC's quests, its stall, more small talk and the
 * farewell, the quests first and the first entry primary; on a quest page what the player can do with the quest.
 */
export function dialogueEntries(page: DialoguePage): DialogueEntry[] {
  if (page.kind === 'quest') return questEntries(page.npc, page.quest)
  const [first, ...rest] = [...page.options.map(option => talkEntry(page.npc, option)), farewell]
  return [{ ...first, primary: true }, ...rest]
}
