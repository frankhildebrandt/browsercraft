import { isCrew } from './crew-roles'
import { biomeLore } from './lore/biomes'
import { crewScripts } from './lore/liner-crew'
import type { CrewScript } from './lore/liner-crew'
import { hashAt } from '../../world/noise'
import { dialogueTopics, introductions } from './npc-lines'
import type { DialogueContext } from './npc-lines'

export type { DialogueContext, DialogueWeather } from './npc-lines'

export interface DialogueLine { readonly topic: string; readonly text: string }

const placeholders = /\{(name|title|island|player)\}/gu

function fill(template: string, context: DialogueContext) {
  return template.replace(placeholders, (_, key: 'name' | 'title' | 'island' | 'player') => context[key])
}

/** Every line that fits `context` with the weight of its topic shared among the topic's lines. */
function candidates(context: DialogueContext) {
  const options = dialogueTopics.filter(topic => topic.when(context)).flatMap(topic =>
    topic.lines.map(template => ({ topic: topic.id, text: fill(template, context), weight: topic.weight / topic.lines.length })))
  const addLore = (topic: string, stories: readonly string[]) => {
    for (const text of stories) options.push({ topic, text, weight: 3 / stories.length })
  }
  if (context.biome) addLore('biome-lore', biomeLore[context.biome].stories)
  if (context.placeLore) addLore('place-lore', context.placeLore)
  return options
}

/** Topics an NPC says as they are, without mentioning the work it is busy with. */
export const isAnnouncement = (topic: string) => topic === 'intro' || topic === 'duty'

/**
 * What one player has heard from one NPC. The first talk introduces the NPC; later lines are drawn by weight from the
 * topics that fit the moment, deterministically from `seed` and the number of talks, and never repeat directly.
 * A member of a ship's company tells the lines of its script in turn instead.
 */
export class NpcConversation {
  private talks = 0
  private last?: string

  constructor(private readonly seed: number) {}

  next(context: DialogueContext): DialogueLine {
    const line = this.talks ? this.reply(context) : { topic: 'intro', text: fill(introductions[context.role], context) }
    this.talks++
    this.last = line.text
    return line
  }

  private reply(context: DialogueContext): DialogueLine {
    return isCrew(context.role) ? this.recite(crewScripts[context.role], context) : this.pick(context)
  }

  /** The next line of a script, which a rambling teller enters at a place of its own for every listener. */
  private recite({ lines, rambling }: CrewScript, context: DialogueContext): DialogueLine {
    const start = rambling ? Math.floor(hashAt(context.npc, 0, 5011, this.seed) * lines.length) : 0
    return { topic: 'duty', text: fill(lines[(start + this.talks - 1) % lines.length], context) }
  }

  private pick(context: DialogueContext): DialogueLine {
    const options = candidates(context).filter(option => option.text !== this.last)
    const total = options.reduce((sum, option) => sum + option.weight, 0)
    let roll = hashAt(this.talks, context.npc, 5003, this.seed) * total
    const chosen = options.find(option => (roll -= option.weight) < 0) ?? options[options.length - 1]
    return { topic: chosen.topic, text: chosen.text }
  }
}
