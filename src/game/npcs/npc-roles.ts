import type { OutfitId } from '../../characters/outfits'
import { TRADER_ROLES } from '../trade/trader-roles'
import { CREW_ROLES } from './crew-roles'
import type { NpcChore } from './npc-chores'

export const NPC_ROLES = ['harbormaster', 'fisher', 'villager', 'innkeeper', 'baker', 'farmer', 'potter', 'gardener', 'forester',
  'miner', 'warden', 'stargazer', ...TRADER_ROLES, ...CREW_ROLES] as const
export type NpcRole = typeof NPC_ROLES[number]

/** Icon drawn beside an NPC's name tag. */
export type NpcIcon = 'anchor' | 'fish' | 'house' | 'mug' | 'bread' | 'wheat' | 'sack' | 'basket' | 'brick' | 'gem' | 'pot' |
  'sprout' | 'pine' | 'pick' | 'lantern' | 'star' | 'wheel' | 'gear' | 'key' | 'bell'

interface NpcRoleInfo {
  /** German job title for a woman and for a man. */
  readonly titles: readonly [female: string, male: string]
  readonly icon: NpcIcon
  /** How many columns around its home the NPC strolls. */
  readonly radius: number
  /** Work the role does at the work spots of its prefab, in order of preference when a spot asks for none of them. */
  readonly chores: readonly [NpcChore, ...NpcChore[]]
  /** Work clothes the role wears instead of the island's everyday outfit. */
  readonly outfit?: OutfitId
  /** Whether the role keeps the headwear of its outfit. */
  readonly headwear?: true
}

export const npcRoles: Readonly<Record<NpcRole, NpcRoleInfo>> = {
  harbormaster: { titles: ['Hafenmeisterin', 'Hafenmeister'], icon: 'anchor', radius: 3, chores: ['watch', 'stock'], outfit: 'harbor', headwear: true },
  fisher: { titles: ['Fischerin', 'Fischer'], icon: 'fish', radius: 3, chores: ['fish', 'hammer'], outfit: 'coast', headwear: true },
  villager: { titles: ['Inselbewohnerin', 'Inselbewohner'], icon: 'house', radius: 10, chores: ['sweep', 'water', 'harvest'] },
  innkeeper: { titles: ['Wirtin', 'Wirt'], icon: 'mug', radius: 4, chores: ['sweep', 'stock'] },
  baker: { titles: ['Bäckerin', 'Bäcker'], icon: 'bread', radius: 4, chores: ['stoke', 'stock'] },
  farmer: { titles: ['Bäuerin', 'Bauer'], icon: 'wheat', radius: 8, chores: ['harvest', 'water', 'hammer'], outfit: 'trail' },
  potter: { titles: ['Töpferin', 'Töpfer'], icon: 'pot', radius: 5, chores: ['stoke', 'stock', 'hammer'], outfit: 'forge' },
  gardener: { titles: ['Gärtnerin', 'Gärtner'], icon: 'sprout', radius: 6, chores: ['harvest', 'water'], outfit: 'trail' },
  forester: { titles: ['Försterin', 'Förster'], icon: 'pine', radius: 7, chores: ['chop', 'watch'], outfit: 'forest', headwear: true },
  miner: { titles: ['Bergfrau', 'Bergmann'], icon: 'pick', radius: 5, chores: ['mine', 'stock'], outfit: 'forge', headwear: true },
  warden: { titles: ['Wächterin', 'Wächter'], icon: 'lantern', radius: 5, chores: ['watch', 'sweep'], outfit: 'city', headwear: true },
  stargazer: { titles: ['Sterndeuterin', 'Sterndeuter'], icon: 'star', radius: 4, chores: ['study', 'watch'] },
  merchant: { titles: ['Krämerin', 'Krämer'], icon: 'sack', radius: 2, chores: ['stock', 'sweep'] },
  grocer: { titles: ['Marktbäuerin', 'Marktbauer'], icon: 'basket', radius: 3, chores: ['stock', 'harvest'], outfit: 'trail' },
  builder: { titles: ['Baustoffhändlerin', 'Baustoffhändler'], icon: 'brick', radius: 3, chores: ['stock', 'hammer'] },
  curio: { titles: ['Kuriositätenhändlerin', 'Kuriositätenhändler'], icon: 'gem', radius: 3, chores: ['stock', 'study'] },
  captain: { titles: ['Kapitänin', 'Kapitän'], icon: 'wheel', radius: 2, chores: ['watch'], outfit: 'harbor', headwear: true },
  officer: { titles: ['Erste Offizierin', 'Erster Offizier'], icon: 'wheel', radius: 2, chores: ['watch'], outfit: 'harbor', headwear: true },
  engineer: { titles: ['Leitende Ingenieurin', 'Leitender Ingenieur'], icon: 'gear', radius: 2, chores: ['study'], outfit: 'forge' },
  stoker: { titles: ['Heizerin', 'Heizer'], icon: 'gear', radius: 2, chores: ['stoke'], outfit: 'forge' },
  purser: { titles: ['Zahlmeisterin', 'Zahlmeister'], icon: 'key', radius: 2, chores: ['study'], outfit: 'harbor' },
  steward: { titles: ['Stewardess', 'Steward'], icon: 'bell', radius: 2, chores: ['watch'], outfit: 'harbor' },
}

export const isNpcRole = (value: unknown): value is NpcRole => NPC_ROLES.includes(value as NpcRole)

/** Job title of `role`, matching the presentation of the character (0 man, 1 woman). */
export function npcTitle(role: NpcRole, presentation: number) {
  return npcRoles[role].titles[presentation === 1 ? 0 : 1]
}
