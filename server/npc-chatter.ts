import { decodeAppearance } from '../src/characters/appearance'
import { outfitForBiome } from '../src/characters/outfits'
import type { IslandSimulation } from '../src/game/island-simulation'
import type { NpcProfile } from '../src/game/npcs/npc-census'
import { npcChores } from '../src/game/npcs/npc-chores'
import type { NpcChore } from '../src/game/npcs/npc-chores'
import { isAnnouncement, NpcConversation } from '../src/game/npcs/npc-dialogue'
import type { DialogueContext } from '../src/game/npcs/npc-dialogue'
import { startledLines } from '../src/game/npcs/npc-lines'
import { npcTitle } from '../src/game/npcs/npc-roles'
import { hashAt, seedHash } from '../src/world/noise'

/** The player an NPC chats with. */
export interface ChatPartner { readonly id: string; readonly name: string; readonly hungry: boolean; readonly freeBuild: boolean }

/** What an NPC is up to when a player addresses it. */
export interface ChatMood { readonly startled: boolean; readonly chore?: NpcChore }

/**
 * The small talk of an island's NPCs: one conversation per player and NPC, so nobody hears the same line twice in a
 * row. A startled NPC talks about the blast, a working one mentions what it is busy with before its small talk.
 */
export class NpcChatter {
  private readonly conversations = new Map<string, NpcConversation>()

  constructor(private readonly island: IslandSimulation, private readonly islandName: string) {}

  forget(partner: string) {
    for (const key of this.conversations.keys()) if (key.startsWith(`${partner}:`)) this.conversations.delete(key)
  }

  /** The next line of NPC `profile` for `partner`, at the island's current weather and time of day. */
  line(profile: NpcProfile, partner: ChatPartner, { startled, chore }: ChatMood, clock: number): string {
    if (startled) return startledLines[Math.floor(hashAt(profile.id, clock, 0, 4721) * startledLines.length)]
    const key = `${partner.id}:${profile.id}`
    let conversation = this.conversations.get(key)
    if (!conversation) this.conversations.set(key, conversation = new NpcConversation(seedHash(key)))
    const { topic, text } = conversation.next(this.context(profile, partner))
    return chore && !isAnnouncement(topic) ? `Ich bin gerade dabei, ${npcChores[chore].doing}. ${text}` : text
  }

  private context(profile: NpcProfile, partner: ChatPartner): DialogueContext {
    const { world, weather, moment } = this.island
    const presentation = decodeAppearance(profile.avatar)?.features.presentation ?? 0
    return {
      npc: profile.id, role: profile.role, name: profile.name, title: npcTitle(profile.role, presentation), island: this.islandName,
      biome: world.terrain.biome, placeLore: profile.placeLore,
      climate: outfitForBiome(world.terrain.biome), weather: weather.sample(moment.weatherTime, moment.time), time: moment.time,
      hungry: partner.hungry, player: partner.name, freeBuild: partner.freeBuild,
    }
  }
}
